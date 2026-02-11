import { useState, useEffect } from 'react';

interface FocusItem {
  tag: string;
  text: string;
  selector: string;
  tabIndex: number;
  index: number;
}

// Tag → readable label + icon color
const TAG_INFO: Record<string, { label: string; color: string }> = {
  a: { label: 'Link', color: '#3b82f6' },
  button: { label: 'Button', color: '#22c55e' },
  input: { label: 'Input', color: '#f59e0b' },
  select: { label: 'Select', color: '#a855f7' },
  textarea: { label: 'Textarea', color: '#f97316' },
};

const DEFAULT_TAG = { label: 'Element', color: '#6b7280' };

export default function FocusOrderPage() {
  const [items, setItems] = useState<FocusItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [indicatorsOn, setIndicatorsOn] = useState(false);

  function scanFocusOrder() {
    setLoading(true);
    chrome.runtime.sendMessage({ type: 'SCAN_FOCUS_ORDER' }).then((response) => {
      if (response?.items) setItems(response.items as FocusItem[]);
      setLoading(false);
    }).catch(() => setLoading(false));
  }

  useEffect(() => { scanFocusOrder(); }, []);

  // Clean up overlays on unmount
  useEffect(() => {
    return () => {
      chrome.runtime.sendMessage({ type: 'HIDE_FOCUS_INDICATORS' }).catch(() => {});
    };
  }, []);

  function toggleIndicators() {
    const newState = !indicatorsOn;
    setIndicatorsOn(newState);
    chrome.runtime.sendMessage({
      type: newState ? 'SHOW_FOCUS_INDICATORS' : 'HIDE_FOCUS_INDICATORS',
    }).catch(() => {});
  }

  function highlightItem(selector: string) {
    chrome.runtime.sendMessage({ type: 'HIGHLIGHT_ISSUE', selector, severity: 'medium' }).catch(() => {});
  }

  // Flag items with positive tabindex (common accessibility issue)
  const hasTabIndexIssues = items.some((item) => item.tabIndex > 0);

  return (
    <div className="space-y-1">
      {/* Header with Indicators toggle */}
      <div className="flex items-center justify-between px-1 pb-2">
        <p className="text-sm text-gray-500 flex-1 pr-3">
          Focus order determines how keyboard users navigate your page.{' '}
          <a
            href="https://www.w3.org/WAI/WCAG21/Understanding/focus-order.html"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#5b4fcf] underline"
          >
            WCAG 2.4.3
          </a>
        </p>
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-xs text-gray-500 font-medium">Show</span>
          <button
            onClick={toggleIndicators}
            className={`relative w-[56px] h-7 rounded-full transition-colors ${
              indicatorsOn ? 'bg-green-500' : 'bg-gray-300'
            }`}
          >
            <span className={`absolute top-0.5 w-6 h-6 rounded-full bg-white shadow transition-transform ${
              indicatorsOn ? 'translate-x-[28px]' : 'translate-x-0.5'
            }`} />
            <span className={`absolute inset-0 flex items-center text-[10px] font-bold text-white ${
              indicatorsOn ? 'justify-start pl-1.5' : 'justify-end pr-1.5'
            }`}>
              {indicatorsOn ? 'ON' : 'OFF'}
            </span>
          </button>
        </div>
      </div>

      {/* TabIndex warning */}
      {!loading && hasTabIndexIssues && (
        <div className="mx-1 px-3 py-2 bg-amber-50 border border-amber-200 rounded-lg">
          <p className="text-xs text-amber-700">
            <strong>Warning:</strong> Some elements use positive{' '}
            <code className="text-[10px] bg-amber-100 px-1 py-0.5 rounded">tabindex</code>{' '}
            values, which override natural focus order and can confuse keyboard users.
          </p>
        </div>
      )}

      {/* Loading */}
      {loading && (
        <div className="flex items-center justify-center gap-2 py-8 text-gray-400">
          <div className="w-4 h-4 border-2 border-gray-300 border-t-[#c93a30] rounded-full animate-spin" />
          <span className="text-sm">Scanning focus order...</span>
        </div>
      )}

      {/* Focus items */}
      {!loading && items.length > 0 && (
        <>
          <div className="text-xs text-gray-400 px-1 pb-1">
            {items.length} focusable element{items.length !== 1 ? 's' : ''}
          </div>
          <div className="space-y-0.5">
            {items.map((item) => {
              const tagInfo = TAG_INFO[item.tag] || DEFAULT_TAG;

              return (
                <div key={item.index} className="border-b border-gray-100 last:border-b-0">
                  <button
                    onClick={() => highlightItem(item.selector)}
                    className="w-full flex items-center gap-3 py-3 px-1 hover:bg-gray-50/50 text-left transition-colors"
                  >
                    {/* Numbered circle */}
                    <span className="w-7 h-7 rounded-full bg-[#c93a30] text-white text-xs font-bold flex items-center justify-center shrink-0">
                      {item.index}
                    </span>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-gray-800 truncate">
                        {item.text || '(no accessible text)'}
                      </p>
                      <div className="flex items-center gap-2 mt-0.5">
                        {/* Tag type badge */}
                        <span
                          className="text-[10px] font-semibold rounded px-1.5 py-0.5"
                          style={{
                            backgroundColor: `${tagInfo.color}15`,
                            color: tagInfo.color,
                            border: `1px solid ${tagInfo.color}30`,
                          }}
                        >
                          {tagInfo.label}
                        </span>
                        <span className="text-[10px] text-gray-400 font-mono">
                          &lt;{item.tag}&gt;
                        </span>
                      </div>
                    </div>

                    {/* TabIndex warning */}
                    {item.tabIndex > 0 && (
                      <span className="text-[10px] bg-amber-50 text-amber-700 border border-amber-200 rounded px-1.5 py-0.5 font-mono shrink-0">
                        tabindex={item.tabIndex}
                      </span>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Empty state */}
      {!loading && items.length === 0 && (
        <div className="text-center py-8">
          <p className="text-sm text-gray-400">No focusable elements found.</p>
          <p className="text-xs text-gray-400 mt-1">
            Interactive elements like links, buttons, and form inputs are automatically focusable.
          </p>
        </div>
      )}

      {/* Re-scan */}
      {!loading && (
        <div className="pt-2 px-1">
          <button
            onClick={scanFocusOrder}
            className="w-full py-2 px-4 text-sm text-gray-600 border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors"
          >
            Re-scan
          </button>
        </div>
      )}

      {/* Tips */}
      <div className="py-3.5 px-1">
        <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
          Focus order tips
        </h3>
        <ul className="space-y-1.5 text-sm text-gray-600">
          <li className="flex items-start gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-green-400 mt-1.5 shrink-0" />
            Use natural DOM order — avoid positive tabindex values
          </li>
          <li className="flex items-start gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-green-400 mt-1.5 shrink-0" />
            Ensure focus order matches visual reading order
          </li>
          <li className="flex items-start gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-green-400 mt-1.5 shrink-0" />
            Make all interactive elements keyboard-accessible
          </li>
          <li className="flex items-start gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-green-400 mt-1.5 shrink-0" />
            Add visible focus indicators for all focusable elements
          </li>
        </ul>
      </div>
    </div>
  );
}
