import { useState, useEffect, useRef } from 'react';

export default function DyslexiaPage() {
  const [active, setActive] = useState(false);
  const [intensity, setIntensity] = useState(50);
  const activeRef = useRef(active);
  activeRef.current = active;

  // Cleanup: disable simulation when navigating away
  useEffect(() => {
    return () => {
      if (activeRef.current) {
        chrome.runtime.sendMessage({
          type: 'TOGGLE_SIMULATION',
          simulationType: 'dyslexia',
          enabled: false,
        }).catch(() => {});
      }
    };
  }, []);

  function toggle() {
    const newState = !active;
    setActive(newState);
    chrome.runtime.sendMessage({
      type: 'TOGGLE_SIMULATION',
      simulationType: 'dyslexia',
      enabled: newState,
      intensity,
    }).catch(() => {});
  }

  function updateIntensity(value: number) {
    setIntensity(value);
    if (active) {
      chrome.runtime.sendMessage({
        type: 'TOGGLE_SIMULATION',
        simulationType: 'dyslexia',
        enabled: true,
        intensity: value,
      }).catch(() => {});
    }
  }

  return (
    <div className="space-y-1">
      <p className="text-sm text-gray-500 px-1 pb-3">
        Dyslexia affects 10-15% of the population, making reading difficult due to how the brain processes written language.{' '}
        <a
          href="https://www.bdadyslexia.org.uk/dyslexia/about-dyslexia"
          target="_blank"
          rel="noopener noreferrer"
          className="text-[#5b4fcf] underline"
        >
          Read more
        </a>
      </p>

      {/* Toggle */}
      <div className="border-b border-gray-100">
        <div className="flex items-center justify-between py-3.5 px-1">
          <span className="text-sm font-medium text-gray-900">Dyslexia simulation</span>
          <button
            onClick={toggle}
            className={`relative w-[72px] h-8 rounded-full transition-colors ${
              active ? 'bg-green-500' : 'bg-gray-300'
            }`}
          >
            <span className={`absolute top-1 w-6 h-6 rounded-full bg-white shadow transition-transform ${
              active ? 'translate-x-[42px]' : 'translate-x-1'
            }`} />
            <span className={`absolute inset-0 flex items-center text-[11px] font-bold text-white ${
              active ? 'justify-start pl-2.5' : 'justify-end pr-2.5'
            }`}>
              {active ? 'ON' : 'OFF'}
            </span>
          </button>
        </div>
      </div>

      {/* Intensity slider + info when active */}
      {active && (
        <div className="px-1 py-3 space-y-3 border-b border-gray-100">
          <div>
            <div className="text-xs text-gray-500 mb-1.5">Intensity: {intensity}%</div>
            <input
              type="range"
              min="10"
              max="100"
              step="5"
              value={intensity}
              onChange={(e) => updateIntensity(Number(e.target.value))}
              className="w-full h-2 rounded-full appearance-none cursor-pointer"
              style={{
                background: `linear-gradient(to right, #22c55e ${intensity}%, #e5e7eb ${intensity}%)`,
              }}
            />
            <div className="flex justify-between text-[10px] text-gray-400 mt-1">
              <span>Mild</span>
              <span>Severe</span>
            </div>
          </div>
          <p className="text-sm text-gray-600">
            Letters shift and rotate, font changes to approximate reading difficulties, and word spacing increases. Higher intensity means faster, more chaotic movement.
          </p>
        </div>
      )}

      {/* What this simulates */}
      <div className="border-b border-gray-100 py-3.5 px-1">
        <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">What this simulates</h3>
        <ul className="space-y-1.5 text-sm text-gray-600">
          <li className="flex items-start gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-gray-300 mt-1.5 shrink-0" />
            Letters appear to shift and rotate slightly
          </li>
          <li className="flex items-start gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-gray-300 mt-1.5 shrink-0" />
            Font changes to approximate common reading difficulties
          </li>
          <li className="flex items-start gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-gray-300 mt-1.5 shrink-0" />
            Word spacing increases to show how layout is affected
          </li>
        </ul>
      </div>

      {/* Tips */}
      <div className="py-3.5 px-1">
        <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Design tips</h3>
        <ul className="space-y-1.5 text-sm text-gray-600">
          <li className="flex items-start gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-green-400 mt-1.5 shrink-0" />
            Use sans-serif fonts with clear letterforms
          </li>
          <li className="flex items-start gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-green-400 mt-1.5 shrink-0" />
            Keep line length between 50-75 characters
          </li>
          <li className="flex items-start gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-green-400 mt-1.5 shrink-0" />
            Use 1.5x or greater line spacing
          </li>
          <li className="flex items-start gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-green-400 mt-1.5 shrink-0" />
            Avoid justified text alignment
          </li>
          <li className="flex items-start gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-green-400 mt-1.5 shrink-0" />
            Use sufficient contrast but avoid pure black on white
          </li>
        </ul>
      </div>
    </div>
  );
}
