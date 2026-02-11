import { useState } from 'react';
import SimulatorToggle from '../components/SimulatorToggle.tsx';
import { CVD_LABELS } from '../../lib/cvd-matrices.ts';

const CVD_TYPES = Object.entries(CVD_LABELS);

const OTHER_SIMS = [
  { id: 'blur', label: 'Low Vision (Blur)', description: 'Simulates blurred vision (3px gaussian blur)' },
  { id: 'dyslexia', label: 'Dyslexia', description: 'Simulates letter shifting and difficulty reading' },
  { id: 'reduced-motion', label: 'Reduced Motion', description: 'Disables all animations and transitions' },
] as const;

export default function SimulatorTab() {
  const [activeSimulation, setActiveSimulation] = useState<string | null>(null);

  function toggleSimulation(type: string, enabled: boolean) {
    const newActive = enabled ? type : null;
    setActiveSimulation(newActive);

    chrome.runtime.sendMessage({
      type: 'TOGGLE_SIMULATION',
      simulationType: type,
      enabled,
    });
  }

  return (
    <div className="space-y-4">
      <p className="text-xs text-gray-500">
        Simulate how users with different disabilities experience this page.
        Only one simulation can be active at a time.
      </p>

      {/* Color Vision Deficiency */}
      <div>
        <h3 className="text-sm font-semibold text-gray-700 mb-2">
          Color Vision Deficiency
        </h3>
        <div className="space-y-1">
          {CVD_TYPES.map(([id, label]) => (
            <SimulatorToggle
              key={id}
              id={id}
              label={label}
              active={activeSimulation === id}
              onToggle={(enabled) => toggleSimulation(id, enabled)}
            />
          ))}
        </div>
      </div>

      {/* Other Simulations */}
      <div>
        <h3 className="text-sm font-semibold text-gray-700 mb-2">
          Other Simulations
        </h3>
        <div className="space-y-1">
          {OTHER_SIMS.map((sim) => (
            <SimulatorToggle
              key={sim.id}
              id={sim.id}
              label={sim.label}
              description={sim.description}
              active={activeSimulation === sim.id}
              onToggle={(enabled) => toggleSimulation(sim.id, enabled)}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
