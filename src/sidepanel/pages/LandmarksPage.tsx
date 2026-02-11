import { useState, useEffect } from 'react';

interface LandmarkInfo {
  role: string;
  tag: string;
  label: string;
  selector: string;
}

// Role → color config (matches the content script overlay colors)
const ROLE_COLORS: Record<string, { bg: string; border: string; dot: string }> = {
  banner: { bg: '#fef2f2', border: '#ef4444', dot: '#ef4444' },
  navigation: { bg: '#f0fdf4', border: '#22c55e', dot: '#22c55e' },
  main: { bg: '#eff6ff', border: '#3b82f6', dot: '#3b82f6' },
  contentinfo: { bg: '#faf5ff', border: '#a855f7', dot: '#a855f7' },
  complementary: { bg: '#fffbeb', border: '#f59e0b', dot: '#f59e0b' },
  search: { bg: '#fdf2f8', border: '#ec4899', dot: '#ec4899' },
  region: { bg: '#f0fdfa', border: '#14b8a6', dot: '#14b8a6' },
  form: { bg: '#fff7ed', border: '#f97316', dot: '#f97316' },
};

const DEFAULT_COLOR = { bg: '#f3f4f6', border: '#6b7280', dot: '#6b7280' };

// Group landmarks by role
function groupByRole(landmarks: LandmarkInfo[]): Record<string, LandmarkInfo[]> {
  const groups: Record<string, LandmarkInfo[]> = {};
  for (const lm of landmarks) {
    if (!groups[lm.role]) groups[lm.role] = [];
    groups[lm.role].push(lm);
  }
  return groups;
}

export default function LandmarksPage() {
  const [landmarks, setLandmarks] = useState<LandmarkInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [labelsOn, setLabelsOn] = useState(false);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());

  function scanLandmarks() {
    setLoading(true);
    chrome.runtime.sendMessage({ type: 'SCAN_LANDMARKS' }).then((response) => {
      if (response?.items) setLandmarks(response.items as LandmarkInfo[]);
      setLoading(false);
    }).catch(() => setLoading(false));
  }

  useEffect(() => { scanLandmarks(); }, []);

  // Auto-show labels on mount, clean up on unmount
  useEffect(() => {
    return () => {
      // Clean up overlays when navigating away
      chrome.runtime.sendMessage({ type: 'HIDE_LANDMARK_LABELS' }).catch(() => {});
    };
  }, []);

  function toggleLabels() {
    const newState = !labelsOn;
    setLabelsOn(newState);
    chrome.runtime.sendMessage({
      type: newState ? 'SHOW_LANDMARK_LABELS' : 'HIDE_LANDMARK_LABELS',
    }).catch(() => {});
  }

  function toggleExpand(role: string) {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(role)) next.delete(role);
      else next.add(role);
      return next;
    });
  }

  function highlightLandmark(selector: string) {
    chrome.runtime.sendMessage({ type: 'HIGHLIGHT_ISSUE', selector, severity: 'low' }).catch(() => {});
  }

  const groups = groupByRole(landmarks);
  // Consistent role ordering
  const roleOrder = ['banner', 'navigation', 'main', 'contentinfo', 'complementary', 'search', 'region', 'form'];
  const sortedRoles = Object.keys(groups).sort((a, b) => {
    const ia = roleOrder.indexOf(a);
    const ib = roleOrder.indexOf(b);
    return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
  });

  return (
    <div className="space-y-1">
      {/* Header with Labels toggle */}
      <div className="flex items-center justify-between px-1 pb-2">
        <p className="text-sm text-gray-500 flex-1 pr-3">
          Landmarks define the structure of your page for screen readers.{' '}
          <a
            href="https://www.w3.org/WAI/ARIA/apg/practices/landmark-regions/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#5b4fcf] underline"
          >
            Learn more
          </a>
        </p>
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-xs text-gray-500 font-medium">Labels</span>
          <button
            onClick={toggleLabels}
            className={`relative w-[56px] h-7 rounded-full transition-colors ${
              labelsOn ? 'bg-green-500' : 'bg-gray-300'
            }`}
          >
            <span className={`absolute top-0.5 w-6 h-6 rounded-full bg-white shadow transition-transform ${
              labelsOn ? 'translate-x-[28px]' : 'translate-x-0.5'
            }`} />
            <span className={`absolute inset-0 flex items-center text-[10px] font-bold text-white ${
              labelsOn ? 'justify-start pl-1.5' : 'justify-end pr-1.5'
            }`}>
              {labelsOn ? 'ON' : 'OFF'}
            </span>
          </button>
        </div>
      </div>

      {/* Loading */}
      {loading && (
        <div className="flex items-center justify-center gap-2 py-8 text-gray-400">
          <div className="w-4 h-4 border-2 border-gray-300 border-t-[#c93a30] rounded-full animate-spin" />
          <span className="text-sm">Scanning landmarks...</span>
        </div>
      )}

      {/* Landmark groups */}
      {!loading && landmarks.length > 0 && (
        <div className="space-y-0.5">
          {sortedRoles.map((role) => {
            const items = groups[role];
            const colors = ROLE_COLORS[role] || DEFAULT_COLOR;
            const isExpanded = expanded.has(role);

            return (
              <div key={role} className="border-b border-gray-100 last:border-b-0">
                {/* Role header */}
                <button
                  onClick={() => toggleExpand(role)}
                  className="w-full flex items-center gap-3 py-3 px-1 hover:bg-gray-50/50 transition-colors"
                >
                  {/* Chevron */}
                  <svg
                    className={`w-4 h-4 text-gray-400 transition-transform shrink-0 ${isExpanded ? 'rotate-90' : ''}`}
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="m9 18 6-6-6-6" />
                  </svg>

                  {/* Role badge */}
                  <span
                    className="text-xs font-semibold rounded px-2 py-0.5 shrink-0"
                    style={{ backgroundColor: colors.bg, color: colors.border, border: `1px solid ${colors.border}40` }}
                  >
                    {role}
                  </span>

                  {/* Count */}
                  <span className="text-xs text-gray-400 ml-auto">
                    {items.length}
                  </span>
                </button>

                {/* Expanded items */}
                {isExpanded && (
                  <div className="pl-8 pb-2 space-y-1">
                    {items.map((lm, i) => (
                      <button
                        key={i}
                        onClick={() => highlightLandmark(lm.selector)}
                        className="w-full flex items-center gap-2 px-2 py-2 rounded-lg hover:bg-gray-50 text-left transition-colors"
                      >
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: colors.dot }}
                        />
                        <div className="flex-1 min-w-0">
                          <span className="text-sm text-gray-700 font-mono">&lt;{lm.tag}&gt;</span>
                          {lm.label && (
                            <span className="text-xs text-gray-400 ml-2 truncate">
                              "{lm.label}"
                            </span>
                          )}
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Empty state */}
      {!loading && landmarks.length === 0 && (
        <div className="text-center py-8">
          <p className="text-sm text-gray-400">No landmarks found on this page.</p>
          <p className="text-xs text-gray-400 mt-1">
            Add semantic HTML elements like &lt;header&gt;, &lt;nav&gt;, &lt;main&gt;, &lt;footer&gt;
          </p>
        </div>
      )}

      {/* Re-scan */}
      {!loading && (
        <div className="pt-2 px-1">
          <button
            onClick={scanLandmarks}
            className="w-full py-2 px-4 text-sm text-gray-600 border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors"
          >
            Re-scan
          </button>
        </div>
      )}

      {/* Expected landmarks info */}
      <div className="py-3.5 px-1">
        <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
          Recommended landmarks
        </h3>
        <ul className="space-y-1.5 text-sm text-gray-600">
          <li className="flex items-start gap-2">
            <span className="w-1.5 h-1.5 rounded-full mt-1.5 shrink-0" style={{ backgroundColor: ROLE_COLORS.banner.dot }} />
            <span><strong className="font-medium">banner</strong> — site header with logo and global nav</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="w-1.5 h-1.5 rounded-full mt-1.5 shrink-0" style={{ backgroundColor: ROLE_COLORS.navigation.dot }} />
            <span><strong className="font-medium">navigation</strong> — groups of navigation links</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="w-1.5 h-1.5 rounded-full mt-1.5 shrink-0" style={{ backgroundColor: ROLE_COLORS.main.dot }} />
            <span><strong className="font-medium">main</strong> — primary content area (exactly one)</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="w-1.5 h-1.5 rounded-full mt-1.5 shrink-0" style={{ backgroundColor: ROLE_COLORS.contentinfo.dot }} />
            <span><strong className="font-medium">contentinfo</strong> — site footer</span>
          </li>
        </ul>
      </div>
    </div>
  );
}
