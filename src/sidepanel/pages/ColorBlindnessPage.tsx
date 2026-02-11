import { useState, useEffect, useRef } from 'react';

interface CVDItem {
  id: string;
  label: string;
  prevalence: string;
}

const CVD_TYPES: CVDItem[] = [
  { id: 'achromatopsia', label: 'Color greatly reduced', prevalence: '1 in 10,000,000' },
  { id: 'deuteranomaly', label: 'Green appears weak', prevalence: '1 in 20' },
  { id: 'deuteranopia', label: 'Green greatly reduced', prevalence: '1 in 100' },
  { id: 'protanomaly', label: 'Red appears weak', prevalence: '1 in 100' },
  { id: 'protanopia', label: 'Red greatly reduced', prevalence: '1 in 100' },
  { id: 'tritanomaly', label: 'Blue appears weak', prevalence: '1 in 100,000' },
  { id: 'tritanopia', label: 'Blue greatly reduced', prevalence: '1 in 100,000' },
  { id: 'achromatomaly', label: 'Color appears weak', prevalence: '1 in 10,000,000' },
];

export default function ColorBlindnessPage() {
  const [activeType, setActiveType] = useState<string | null>(null);
  const activeRef = useRef(activeType);
  activeRef.current = activeType;

  // Cleanup: disable simulation when navigating away
  useEffect(() => {
    return () => {
      if (activeRef.current) {
        chrome.runtime.sendMessage({
          type: 'TOGGLE_SIMULATION',
          simulationType: activeRef.current,
          enabled: false,
        }).catch(() => {});
      }
    };
  }, []);

  function toggle(id: string) {
    if (activeType === id) {
      // Turn off
      chrome.runtime.sendMessage({ type: 'TOGGLE_SIMULATION', simulationType: id, enabled: false }).catch(() => {});
      setActiveType(null);
    } else {
      // Turn off previous if any
      if (activeType) {
        chrome.runtime.sendMessage({ type: 'TOGGLE_SIMULATION', simulationType: activeType, enabled: false }).catch(() => {});
      }
      // Turn on new
      chrome.runtime.sendMessage({ type: 'TOGGLE_SIMULATION', simulationType: id, enabled: true }).catch(() => {});
      setActiveType(id);
    }
  }

  return (
    <div className="space-y-1">
      <p className="text-sm text-gray-500 px-1 pb-3">
        Color blindness affects 8% of all men and about 0.5% of women.{' '}
        <a
          href="https://www.nei.nih.gov/learn-about-eye-health/eye-conditions-and-diseases/color-blindness"
          target="_blank"
          rel="noopener noreferrer"
          className="text-[#5b4fcf] underline"
        >
          Read more
        </a>
      </p>

      {CVD_TYPES.map((cvd) => {
        const isActive = activeType === cvd.id;

        return (
          <div key={cvd.id} className="border-b border-gray-100 last:border-b-0">
            <div className="flex items-center justify-between py-3.5 px-1">
              <div>
                <div className="text-sm font-medium text-gray-900">{cvd.label}</div>
                <div className="flex items-center gap-1 mt-0.5">
                  <svg className="w-3 h-3 text-gray-400" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 14H9V8h2v8zm4 0h-2V8h2v8z" />
                  </svg>
                  <span className="text-xs text-gray-400">{cvd.prevalence}</span>
                </div>
              </div>
              <button
                onClick={() => toggle(cvd.id)}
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
          </div>
        );
      })}
    </div>
  );
}
