import { useState } from 'react';
import type { A11yIssue } from '../../lib/types.ts';
import SeverityBadge from './SeverityBadge.tsx';

interface Props {
  issue: A11yIssue;
}

export default function IssueCard({ issue }: Props) {
  const [expanded, setExpanded] = useState(false);

  function handleHighlight() {
    chrome.runtime.sendMessage({
      type: 'HIGHLIGHT_ISSUE',
      selector: issue.selector,
      severity: issue.severity,
    }).catch(() => {});
  }

  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full text-left px-3 py-2.5 hover:bg-gray-50 transition-colors"
      >
        <div className="flex items-start gap-2">
          <SeverityBadge severity={issue.severity} />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-gray-900 truncate">
              {issue.help}
            </p>
            <p className="text-xs text-gray-500 mt-0.5 truncate">
              {issue.selector}
            </p>
          </div>
          <span className="text-gray-400 text-xs mt-0.5">
            {expanded ? '▲' : '▼'}
          </span>
        </div>
      </button>

      {expanded && (
        <div className="px-3 pb-3 space-y-2 border-t border-gray-100 bg-gray-50">
          <p className="text-xs text-gray-600 mt-2">{issue.description}</p>

          {issue.wcagCriterion && (
            <p className="text-xs">
              <span className="font-medium text-gray-700">WCAG: </span>
              <span className="text-gray-500">{issue.wcagCriterion}</span>
            </p>
          )}

          {issue.failureSummary && (
            <div className="text-xs">
              <span className="font-medium text-gray-700">How to fix: </span>
              <span className="text-gray-500">{issue.failureSummary}</span>
            </div>
          )}

          <div className="text-xs bg-white rounded border border-gray-200 p-2 font-mono overflow-x-auto">
            {issue.html}
          </div>

          <div className="flex gap-2">
            <button
              onClick={handleHighlight}
              className="flex-1 py-1.5 text-xs bg-[#c93a30] text-white rounded hover:bg-[#a83228] transition-colors"
            >
              Highlight on page
            </button>
            <a
              href={issue.helpUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 py-1.5 text-xs border border-gray-300 rounded text-center hover:bg-gray-100"
            >
              Learn more
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
