import { useState, useCallback, useEffect, useRef } from 'react';

interface SimulationItem {
  id: string;
  label: string;
  description: string;
  hasSlider: boolean;
  conflicts?: string[];
}

const SIMULATIONS: SimulationItem[] = [
  {
    id: 'cataracts',
    label: 'Cataracts & myopia',
    description: 'Cataracts cause clouding of the lens, resulting in blurred, hazy vision. Myopia (near-sightedness) makes distant objects appear blurry.',
    hasSlider: true,
  },
  {
    id: 'glare',
    label: 'Glare',
    description: 'Glare is the result of excessive illumination, encountered when outdoors or in artificial lighting. It often causes temporary visual impairment.',
    hasSlider: true,
  },
  {
    id: 'yellowing',
    label: 'Yellowing',
    description: 'With age, the lens of the eye yellows, shifting color perception and reducing the ability to distinguish blues and greens.',
    hasSlider: true,
  },
  {
    id: 'peripheral-vision',
    label: 'Loss of peripheral vision',
    description: 'Tunnel vision restricts sight to a narrow central area. Common in glaucoma and retinitis pigmentosa.',
    hasSlider: true,
    conflicts: ['central-vision'],
  },
  {
    id: 'central-vision',
    label: 'Loss of central vision',
    description: 'Macular degeneration destroys sharp central vision needed for reading, driving, and recognising faces.',
    hasSlider: true,
    conflicts: ['peripheral-vision'],
  },
  {
    id: 'double-vision',
    label: 'Double vision',
    description: 'Diplopia causes overlapping images, making text hard to read and navigation confusing.',
    hasSlider: true,
  },
  {
    id: 'contrast-loss',
    label: 'Loss of contrast',
    description: 'Reduced contrast sensitivity makes it difficult to distinguish objects from their background, especially in low light.',
    hasSlider: true,
  },
];

interface ActiveSim {
  enabled: boolean;
  intensity: number;
}

export default function ImpairedVisionPage() {
  const [state, setState] = useState<Record<string, ActiveSim>>({});
  const stateRef = useRef(state);
  stateRef.current = state;

  // Cleanup: disable all active simulations when navigating away
  useEffect(() => {
    return () => {
      for (const [id, sim] of Object.entries(stateRef.current)) {
        if (sim.enabled) {
          chrome.runtime.sendMessage({
            type: 'TOGGLE_SIMULATION',
            simulationType: id,
            enabled: false,
          }).catch(() => {});
        }
      }
    };
  }, []);

  const sendToggle = useCallback((id: string, enabled: boolean, intensity: number) => {
    chrome.runtime.sendMessage({
      type: 'TOGGLE_SIMULATION',
      simulationType: id,
      enabled,
      intensity,
    }).catch(() => {});
  }, []);

  function toggle(sim: SimulationItem) {
    const current = state[sim.id];
    const isActive = current?.enabled ?? false;

    if (!isActive) {
      const newState = { ...state };
      if (sim.conflicts) {
        for (const conflictId of sim.conflicts) {
          if (newState[conflictId]?.enabled) {
            newState[conflictId] = { ...newState[conflictId], enabled: false };
            sendToggle(conflictId, false, 0);
          }
        }
      }
      const intensity = current?.intensity ?? 60;
      newState[sim.id] = { enabled: true, intensity };
      setState(newState);
      sendToggle(sim.id, true, intensity);
    } else {
      setState({ ...state, [sim.id]: { ...current, enabled: false } });
      sendToggle(sim.id, false, 0);
    }
  }

  function setIntensity(id: string, intensity: number) {
    setState({ ...state, [id]: { enabled: true, intensity } });
    sendToggle(id, true, intensity);
  }

  return (
    <div className="space-y-1">
      <p className="text-sm text-gray-500 px-1 pb-3">
        Impaired vision affects 2.2 billion people globally.{' '}
        <a
          href="https://www.who.int/news-room/fact-sheets/detail/blindness-and-visual-impairment"
          target="_blank"
          rel="noopener noreferrer"
          className="text-[#5b4fcf] underline"
        >
          Read more
        </a>
      </p>

      {SIMULATIONS.map((sim) => {
        const current = state[sim.id];
        const isActive = current?.enabled ?? false;
        const intensity = current?.intensity ?? 60;

        return (
          <div key={sim.id} className="border-b border-gray-100 last:border-b-0">
            {/* Toggle row */}
            <div className="flex items-center justify-between py-3.5 px-1">
              <span className="text-sm font-medium text-gray-900">{sim.label}</span>
              <button
                onClick={() => toggle(sim)}
                className={`relative w-[72px] h-8 rounded-full transition-colors ${
                  isActive ? 'bg-green-500' : 'bg-gray-300'
                }`}
              >
                <span className={`absolute top-1 w-6 h-6 rounded-full bg-white shadow transition-transform ${
                  isActive ? 'translate-x-[42px]' : 'translate-x-1'
                }`} />
                <span className={`absolute inset-0 flex items-center text-[11px] font-bold text-white ${
                  isActive ? 'justify-start pl-2.5' : 'justify-end pr-2.5'
                }`}>
                  {isActive ? 'ON' : 'OFF'}
                </span>
              </button>
            </div>

            {/* Expanded: slider + description */}
            {isActive && sim.hasSlider && (
              <div className="pb-4 px-1 space-y-3">
                <div>
                  <div className="text-xs text-gray-500 mb-1.5">Amount: {intensity}%</div>
                  <input
                    type="range"
                    min="10"
                    max="100"
                    step="5"
                    value={intensity}
                    onChange={(e) => setIntensity(sim.id, Number(e.target.value))}
                    className="w-full h-2 rounded-full appearance-none cursor-pointer"
                    style={{
                      background: `linear-gradient(to right, #22c55e ${intensity}%, #e5e7eb ${intensity}%)`,
                    }}
                  />
                </div>
                <p className="text-sm text-gray-600">{sim.description}</p>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
