import { useState, useEffect } from 'react';

interface HeadingInfo {
  level: number;
  text: string;
  selector: string;
}

// Heading level → color (matches overlay colors)
const LEVEL_COLORS: Record<number, { bg: string; text: string }> = {
  1: { bg: '#c93a30', text: '#ffffff' },
  2: { bg: '#16a34a', text: '#ffffff' },
  3: { bg: '#7c3aed', text: '#ffffff' },
  4: { bg: '#2563eb', text: '#ffffff' },
  5: { bg: '#d97706', text: '#ffffff' },
  6: { bg: '#6b7280', text: '#ffffff' },
};

type HeadingIssue = { index: number; message: string };

function findIssues(headings: HeadingInfo[]): HeadingIssue[] {
  const issues: HeadingIssue[] = [];
  if (headings.length === 0) return issues;

  if (headings[0]?.level !== 1) {
    issues.push({ index: 0, message: 'Page should start with H1' });
  }

  const h1Count = headings.filter((h) => h.level === 1).length;
  if (h1Count > 1) {
    headings.forEach((h, i) => {
      if (h.level === 1 && i > 0) {
        issues.push({ index: i, message: 'Multiple H1 headings' });
      }
    });
  }

  for (let i = 1; i < headings.length; i++) {
    if (headings[i].level > headings[i - 1].level + 1) {
      issues.push({
        index: i,
        message: `Skipped level: H${headings[i - 1].level} → H${headings[i].level}`,
      });
    }
  }

  return issues;
}

export default function HeadingsPage() {
  const [headings, setHeadings] = useState<HeadingInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [labelsOn, setLabelsOn] = useState(false);

  function scanHeadings() {
    setLoading(true);
    chrome.runtime.sendMessage({ type: 'SCAN_HEADINGS' }).then((response) => {
      if (response?.items) setHeadings(response.items as HeadingInfo[]);
      setLoading(false);
    }).catch(() => setLoading(false));
  }

  useEffect(() => { scanHeadings(); }, []);

  // Clean up overlays on unmount
  useEffect(() => {
    return () => {
      chrome.runtime.sendMessage({ type: 'HIDE_HEADING_LABELS' }).catch(() => {});
    };
  }, []);

  function toggleLabels() {
    const newState = !labelsOn;
    setLabelsOn(newState);
    chrome.runtime.sendMessage({
      type: newState ? 'SHOW_HEADING_LABELS' : 'HIDE_HEADING_LABELS',
    }).catch(() => {});
  }

  function highlightHeading(selector: string) {
    chrome.runtime.sendMessage({ type: 'HIGHLIGHT_ISSUE', selector, severity: 'low' }).catch(() => {});
  }

  const issues = findIssues(headings);
  const issueIndices = new Set(issues.map((i) => i.index));
  const issueByIndex = new Map(issues.map((i) => [i.index, i.message]));

  return (
    <div className="space-y-1">
      {/* Header with Labels toggle */}
      <div className="flex items-center justify-between px-1 pb-2">
        <p className="text-sm text-gray-500 flex-1 pr-3">
          Make your website accessible to people using screen-readers by defining the
          organization of content on your web page.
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

      {/* Global issues banner */}
      {!loading && issues.length > 0 && (
        <div className="mx-1 px-3 py-2 bg-amber-50 border border-amber-200 rounded-lg">
          <p className="text-xs text-amber-700 font-medium">
            {issues.length} heading structure issue{issues.length !== 1 ? 's' : ''} found
          </p>
        </div>
      )}

      {/* Loading */}
      {loading && (
        <div className="flex items-center justify-center gap-2 py-8 text-gray-400">
          <div className="w-4 h-4 border-2 border-gray-300 border-t-[#c93a30] rounded-full animate-spin" />
          <span className="text-sm">Scanning headings...</span>
        </div>
      )}

      {/* Heading list */}
      {!loading && headings.length > 0 && (
        <div className="space-y-0.5">
          {headings.map((h, i) => {
            const colors = LEVEL_COLORS[h.level] || LEVEL_COLORS[6];
            const hasIssue = issueIndices.has(i);
            const issueMsg = issueByIndex.get(i);

            return (
              <div key={i} className="border-b border-gray-100 last:border-b-0">
                <button
                  onClick={() => highlightHeading(h.selector)}
                  className="w-full flex items-center gap-3 py-3 px-1 hover:bg-gray-50/50 text-left transition-colors"
                >
                  {/* Level badge */}
                  <span
                    className="text-[11px] font-bold rounded px-2 py-0.5 shrink-0 min-w-[30px] text-center"
                    style={{ backgroundColor: colors.bg, color: colors.text }}
                  >
                    H{h.level}
                  </span>

                  {/* Heading text */}
                  <span className="text-sm text-gray-800 truncate flex-1 min-w-0">
                    {h.text || '(empty heading)'}
                  </span>

                  {/* Status icon */}
                  {hasIssue ? (
                    <svg className="w-4 h-4 text-amber-500 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M12 9v4" />
                      <path d="M12 17h.01" />
                      <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                    </svg>
                  ) : (
                    <svg className="w-4 h-4 text-green-500 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  )}
                </button>

                {/* Issue detail */}
                {hasIssue && issueMsg && (
                  <div className="pl-12 pr-1 pb-2">
                    <p className="text-xs text-amber-600">{issueMsg}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Empty state */}
      {!loading && headings.length === 0 && (
        <div className="text-center py-8">
          <p className="text-sm text-gray-400">No headings found on this page.</p>
          <p className="text-xs text-gray-400 mt-1">
            Add heading elements (H1–H6) to structure your content.
          </p>
        </div>
      )}

      {/* Re-scan */}
      {!loading && (
        <div className="pt-2 px-1">
          <button
            onClick={scanHeadings}
            className="w-full py-2 px-4 text-sm text-gray-600 border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors"
          >
            Re-scan
          </button>
        </div>
      )}

      {/* Tips */}
      <div className="py-3.5 px-1">
        <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
          Heading structure tips
        </h3>
        <ul className="space-y-1.5 text-sm text-gray-600">
          <li className="flex items-start gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-green-400 mt-1.5 shrink-0" />
            Start with exactly one H1 per page
          </li>
          <li className="flex items-start gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-green-400 mt-1.5 shrink-0" />
            Don't skip levels (e.g. H2 → H4)
          </li>
          <li className="flex items-start gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-green-400 mt-1.5 shrink-0" />
            Use headings to create a logical outline
          </li>
          <li className="flex items-start gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-green-400 mt-1.5 shrink-0" />
            Don't use headings just for visual styling
          </li>
        </ul>
      </div>
    </div>
  );
}
