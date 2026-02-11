import { useState, useEffect, useRef } from 'react';

interface AnimatedItem {
  selector: string;
  tag: string;
  text: string;
  animationType: 'animation' | 'transition';
  name: string;
  duration: string;
}

export default function ReducedMotionPage() {
  const [active, setActive] = useState(false);
  const [items, setItems] = useState<AnimatedItem[]>([]);
  const [hasReducedMotionRules, setHasReducedMotionRules] = useState(false);
  const [scanned, setScanned] = useState(false);
  const activeRef = useRef(active);
  activeRef.current = active;

  // Cleanup: disable simulation when navigating away
  useEffect(() => {
    return () => {
      if (activeRef.current) {
        chrome.runtime.sendMessage({
          type: 'TOGGLE_SIMULATION',
          simulationType: 'reduced-motion',
          enabled: false,
        }).catch(() => {});
      }
    };
  }, []);

  // Auto-scan on mount
  useEffect(() => {
    chrome.runtime.sendMessage({ type: 'SCAN_MOTION' }).then((res: any) => {
      if (res?.items) setItems(res.items);
      if (res?.hasReducedMotionRules !== undefined) setHasReducedMotionRules(res.hasReducedMotionRules);
      setScanned(true);
    }).catch(() => setScanned(true));
  }, []);

  function toggle() {
    const newState = !active;
    setActive(newState);
    chrome.runtime.sendMessage({
      type: 'TOGGLE_SIMULATION',
      simulationType: 'reduced-motion',
      enabled: newState,
      intensity: 100,
    }).catch(() => {});
  }

  const animations = items.filter((i) => i.animationType === 'animation');
  const transitions = items.filter((i) => i.animationType === 'transition');

  return (
    <div className="space-y-1">
      <p className="text-sm text-gray-500 px-1 pb-3">
        Motion can trigger vestibular disorders, seizures, or distract users.
        Test how your page works when animations are disabled.{' '}
        <a
          href="https://www.w3.org/WAI/WCAG21/Understanding/animation-from-interactions.html"
          target="_blank"
          rel="noopener noreferrer"
          className="text-[#5b4fcf] underline"
        >
          WCAG 2.3.3
        </a>
      </p>

      {/* Toggle */}
      <div className="border-b border-gray-100">
        <div className="flex items-center justify-between py-3.5 px-1">
          <span className="text-sm font-medium text-gray-900">Reduce animations</span>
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

      {active && (
        <div className="px-1 py-3 border-b border-gray-100">
          <p className="text-sm text-gray-600">
            All CSS animations, transitions, and smooth scroll are disabled.
            Autoplay videos are paused. Check if the page content is still
            understandable without motion.
          </p>
        </div>
      )}

      {/* Audit results */}
      {scanned && (
        <div className="py-3 px-1 space-y-3">
          {/* prefers-reduced-motion support check */}
          <div className={`flex items-start gap-2.5 p-3 rounded-xl ${
            hasReducedMotionRules ? 'bg-emerald-50' : 'bg-red-50'
          }`}>
            <span className="text-base mt-0.5">
              {hasReducedMotionRules ? '✓' : '✗'}
            </span>
            <div>
              <div className={`text-sm font-medium ${
                hasReducedMotionRules ? 'text-emerald-800' : 'text-red-800'
              }`}>
                {hasReducedMotionRules
                  ? 'prefers-reduced-motion detected'
                  : 'No prefers-reduced-motion rules found'}
              </div>
              <div className={`text-xs mt-0.5 ${
                hasReducedMotionRules ? 'text-emerald-600' : 'text-red-600'
              }`}>
                {hasReducedMotionRules
                  ? 'This page has CSS rules that respond to the reduced motion preference.'
                  : 'This page does not use @media (prefers-reduced-motion). Users who need reduced motion won\'t get it automatically.'}
              </div>
            </div>
          </div>

          {/* Animated elements found */}
          {items.length > 0 ? (
            <div className="space-y-2">
              <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                Animated elements ({items.length})
              </h3>

              {animations.length > 0 && (
                <div className="space-y-1">
                  <div className="text-xs font-medium text-gray-700">
                    CSS Animations ({animations.length})
                  </div>
                  {animations.map((item, i) => (
                    <AnimatedRow key={`a-${i}`} item={item} />
                  ))}
                </div>
              )}

              {transitions.length > 0 && (
                <div className="space-y-1">
                  <div className="text-xs font-medium text-gray-700 mt-2">
                    Transitions ({transitions.length})
                  </div>
                  {transitions.map((item, i) => (
                    <AnimatedRow key={`t-${i}`} item={item} />
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-start gap-2.5 p-3 rounded-xl bg-emerald-50">
              <span className="text-base mt-0.5">✓</span>
              <div>
                <div className="text-sm font-medium text-emerald-800">No active animations detected</div>
                <div className="text-xs text-emerald-600 mt-0.5">
                  This page doesn&apos;t appear to have running CSS animations or transitions.
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Info */}
      <div className="py-3 px-1">
        <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
          What gets disabled
        </h3>
        <ul className="space-y-1.5 text-sm text-gray-600">
          <li className="flex items-start gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-gray-300 mt-1.5 shrink-0" />
            CSS animations and transitions
          </li>
          <li className="flex items-start gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-gray-300 mt-1.5 shrink-0" />
            Smooth scroll behavior
          </li>
          <li className="flex items-start gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-gray-300 mt-1.5 shrink-0" />
            Auto-playing videos
          </li>
          <li className="flex items-start gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-gray-300 mt-1.5 shrink-0" />
            Parallax and scroll-linked effects
          </li>
        </ul>
      </div>
    </div>
  );
}

function AnimatedRow({ item }: { item: AnimatedItem }) {
  return (
    <div className="flex items-center gap-2 py-1.5 px-2 rounded-lg bg-gray-50 text-xs">
      <span className={`shrink-0 px-1.5 py-0.5 rounded font-medium text-white ${
        item.animationType === 'animation' ? 'bg-amber-500' : 'bg-blue-500'
      }`}>
        {item.animationType === 'animation' ? 'anim' : 'trans'}
      </span>
      <div className="min-w-0 flex-1">
        <div className="text-gray-800 font-mono truncate">{item.name}</div>
        <div className="text-gray-400 truncate">
          {item.selector} · {item.duration}
        </div>
      </div>
    </div>
  );
}
