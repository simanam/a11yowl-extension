import { useState, useEffect, useMemo } from 'react';
import { useAxeResults } from '../hooks/useAxeResults.ts';
import IssueCard from '../components/IssueCard.tsx';
import ScoreGauge from '../components/ScoreGauge.tsx';
import { calculateScore } from '../../lib/constants.ts';
import type { A11yIssue } from '../../lib/types.ts';

// --- WCAG Standards ---

type WcagStandard = 'wcag2a' | 'wcag2aa' | 'wcag2aaa' | 'wcag21a' | 'wcag21aa' | 'wcag21aaa' | 'wcag22aa' | 'best-practice';

interface StandardOption {
  value: WcagStandard;
  label: string;
  description: string;
}

const STANDARDS: StandardOption[] = [
  {
    value: 'wcag22aa',
    label: 'WCAG 2.2 AA',
    description: 'The current recommended standard. Most laws and policies reference this level. Covers mobile, low vision, and cognitive needs.',
  },
  {
    value: 'wcag21aa',
    label: 'WCAG 2.1 AA',
    description: 'Widely adopted standard with mobile and low-vision improvements over 2.0. Still the legal baseline in many countries.',
  },
  {
    value: 'wcag2aa',
    label: 'WCAG 2.0 AA',
    description: 'The original widely-adopted standard. Covers core accessibility: contrast, keyboard access, alt text, and form labels.',
  },
  {
    value: 'wcag2a',
    label: 'WCAG 2.0 A',
    description: 'Bare minimum accessibility. Catches only the most severe barriers like missing alt text and keyboard traps.',
  },
  {
    value: 'wcag2aaa',
    label: 'WCAG 2.0 AAA',
    description: 'Highest conformance for 2.0. Stricter contrast (7:1), sign language for video, simpler reading level. Hard to fully achieve.',
  },
  {
    value: 'wcag21a',
    label: 'WCAG 2.1 A',
    description: 'Minimum level of 2.1. Adds mobile touch target and orientation rules to the 2.0 A baseline.',
  },
  {
    value: 'wcag21aaa',
    label: 'WCAG 2.1 AAA',
    description: 'Highest 2.1 conformance. Includes all 2.1 criteria at the strictest level, plus enhanced contrast and timeouts.',
  },
  {
    value: 'best-practice',
    label: 'Best practices',
    description: 'Additional checks beyond WCAG. Not required by any standard but improve usability for everyone.',
  },
];

// Axe tags that map to each standard filter (cumulative — higher levels include lower)
const STANDARD_TAG_SETS: Record<WcagStandard, string[]> = {
  'wcag2a':     ['wcag2a'],
  'wcag2aa':    ['wcag2a', 'wcag2aa'],
  'wcag2aaa':   ['wcag2a', 'wcag2aa', 'wcag2aaa'],
  'wcag21a':    ['wcag2a', 'wcag21a'],
  'wcag21aa':   ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'],
  'wcag21aaa':  ['wcag2a', 'wcag2aa', 'wcag2aaa', 'wcag21a', 'wcag21aa', 'wcag21aaa'],
  'wcag22aa':   ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22a', 'wcag22aa'],
  'best-practice': ['best-practice'],
};

function issueMatchesStandard(issue: A11yIssue, standard: WcagStandard): boolean {
  const allowedTags = STANDARD_TAG_SETS[standard];
  if (!allowedTags) return true;
  return issue.wcagTags.some((tag) => allowedTags.includes(tag));
}

// Extract the best WCAG level label for display (e.g., "WCAG 2.1 AA 1.4.3")
function getWcagLabel(issue: A11yIssue): string | null {
  if (!issue.wcagCriterion) return null;

  // Find the highest WCAG version + level in the tags
  const tags = issue.wcagTags;
  let version = '2.0';
  let level = 'A';

  if (tags.includes('wcag22aa') || tags.includes('wcag22a')) version = '2.2';
  else if (tags.includes('wcag21aaa') || tags.includes('wcag21aa') || tags.includes('wcag21a')) version = '2.1';

  if (tags.includes('wcag2aaa') || tags.includes('wcag21aaa')) level = 'AAA';
  else if (tags.includes('wcag2aa') || tags.includes('wcag21aa') || tags.includes('wcag22aa')) level = 'AA';

  return `WCAG ${version} ${level} ${issue.wcagCriterion}`;
}

// --- Issue Grouping ---

interface RuleGroup {
  ruleId: string;
  help: string;
  severity: A11yIssue['severity'];
  wcagLabel: string | null;
  issues: A11yIssue[];
}

function groupByRule(issues: A11yIssue[]): RuleGroup[] {
  const map = new Map<string, RuleGroup>();
  for (const issue of issues) {
    const existing = map.get(issue.ruleId);
    if (existing) {
      existing.issues.push(issue);
    } else {
      map.set(issue.ruleId, {
        ruleId: issue.ruleId,
        help: issue.help,
        severity: issue.severity,
        wcagLabel: getWcagLabel(issue),
        issues: [issue],
      });
    }
  }
  const order = { critical: 0, high: 1, medium: 2, low: 3 };
  return Array.from(map.values()).sort((a, b) => order[a.severity] - order[b.severity]);
}

// --- Severity Styles ---

const SEVERITY_STYLES = {
  critical: { bg: 'bg-red-50', text: 'text-red-700', border: 'border-red-200', dot: 'bg-red-500', icon: '!' },
  high: { bg: 'bg-orange-50', text: 'text-orange-700', border: 'border-orange-200', dot: 'bg-orange-500', icon: '!' },
  medium: { bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200', dot: 'bg-amber-500', icon: '!' },
  low: { bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200', dot: 'bg-blue-500', icon: 'i' },
};

// --- Component ---

export default function CheckerPage() {
  const { scanResults, isScanning, runScan } = useAxeResults();
  const [expandedRule, setExpandedRule] = useState<string | null>(null);
  const [standard, setStandard] = useState<WcagStandard>('wcag22aa');
  const [showStandardInfo, setShowStandardInfo] = useState(false);

  // Auto-run scan on mount
  useEffect(() => { runScan(); }, [runScan]);

  // Filter issues by selected standard
  const filteredIssues = useMemo(() => {
    if (!scanResults) return [];
    return scanResults.issues.filter((issue) => issueMatchesStandard(issue, standard));
  }, [scanResults, standard]);

  const groups = useMemo(() => groupByRule(filteredIssues), [filteredIssues]);

  // Recalculate score based on filtered issues (selected standard)
  const filteredScore = useMemo(() => {
    if (!scanResults) return 0;
    return calculateScore(filteredIssues, scanResults.passes);
  }, [filteredIssues, scanResults]);

  const selectedStandard = STANDARDS.find((s) => s.value === standard)!;

  return (
    <div className="space-y-4">
      {isScanning && (
        <div className="flex items-center justify-center gap-2 py-10 text-gray-400">
          <div className="w-5 h-5 border-2 border-gray-300 border-t-[#c93a30] rounded-full animate-spin" />
          <span className="text-sm">Running 200+ WCAG checks...</span>
        </div>
      )}

      {scanResults && !isScanning && (
        <>
          {/* Score */}
          <div className="flex items-center justify-center gap-4 py-4">
            <ScoreGauge score={filteredScore} size="lg" />
            <div>
              <div className="text-2xl font-bold text-gray-900">{filteredScore}/100</div>
              <div className="text-xs text-gray-500">{scanResults.passes} checks passed</div>
            </div>
          </div>

          {/* Standard selector */}
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <select
                value={standard}
                onChange={(e) => {
                  setStandard(e.target.value as WcagStandard);
                  setExpandedRule(null);
                }}
                className="flex-1 px-3 py-2 text-sm border border-gray-200 rounded-xl bg-white text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#5b4fcf]/30 focus:border-[#5b4fcf]"
              >
                {STANDARDS.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
              <button
                onClick={() => setShowStandardInfo(!showStandardInfo)}
                className="w-8 h-8 rounded-lg border border-gray-200 flex items-center justify-center text-gray-400 hover:text-gray-600 hover:bg-gray-50 transition-colors shrink-0"
                title="What does this standard mean?"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10" />
                  <path strokeLinecap="round" d="M12 16v-4m0-4h.01" />
                </svg>
              </button>
            </div>

            {/* Standard info panel */}
            {showStandardInfo && (
              <div className="px-3 py-2.5 bg-blue-50 border border-blue-200 rounded-xl">
                <div className="text-xs font-semibold text-blue-800 mb-1">
                  {selectedStandard.label}
                </div>
                <p className="text-xs text-blue-700 leading-relaxed">
                  {selectedStandard.description}
                </p>
              </div>
            )}
          </div>

          {/* Severity summary — counts for filtered issues */}
          <div className="grid grid-cols-4 gap-2">
            {(['critical', 'high', 'medium', 'low'] as const).map((severity) => {
              const count = filteredIssues.filter((i) => i.severity === severity).length;
              return (
                <div key={severity} className={`rounded-xl border p-2.5 text-center ${SEVERITY_STYLES[severity].bg} ${SEVERITY_STYLES[severity].text} ${SEVERITY_STYLES[severity].border}`}>
                  <div className="text-lg font-bold">{count}</div>
                  <div className="text-[10px] uppercase font-medium tracking-wide">{severity}</div>
                </div>
              );
            })}
          </div>

          {/* Grouped issues list */}
          {groups.length > 0 && (
            <div className="space-y-1.5">
              {groups.map((group) => {
                const style = SEVERITY_STYLES[group.severity];
                const isExpanded = expandedRule === group.ruleId;
                return (
                  <div key={group.ruleId}>
                    <button
                      onClick={() => setExpandedRule(isExpanded ? null : group.ruleId)}
                      className="w-full flex items-start gap-2.5 px-3 py-3 rounded-xl hover:bg-gray-50 text-left transition-colors border border-gray-100"
                    >
                      {/* Severity icon */}
                      <span className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 mt-0.5 text-white text-[10px] font-bold ${style.dot}`}>
                        {style.icon}
                      </span>

                      <div className="flex-1 min-w-0">
                        <span className="text-sm text-gray-900 line-clamp-2">{group.help}</span>
                        {group.wcagLabel && (
                          <span className="text-[10px] text-gray-400 block mt-0.5">{group.wcagLabel}</span>
                        )}
                      </div>

                      <span className={`text-xs font-bold rounded-full px-2 py-0.5 shrink-0 ${style.bg} ${style.text}`}>
                        {group.issues.length}
                      </span>
                      <svg
                        className={`w-4 h-4 text-gray-400 transition-transform shrink-0 mt-0.5 ${isExpanded ? 'rotate-180' : ''}`}
                        viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                        strokeLinecap="round" strokeLinejoin="round"
                      >
                        <polyline points="6 9 12 15 18 9" />
                      </svg>
                    </button>

                    {isExpanded && (
                      <div className="pl-6 pr-1 py-2 space-y-2">
                        {group.issues.map((issue) => (
                          <IssueCard key={issue.id} issue={issue} />
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {filteredIssues.length === 0 && (
            <div className="text-center py-8 text-green-600">
              <p className="text-lg font-semibold">No issues found</p>
              <p className="text-sm text-gray-500 mt-1">
                {scanResults.issues.length > 0
                  ? `No issues match ${selectedStandard.label}. Try a stricter standard.`
                  : 'This page passes all WCAG checks.'}
              </p>
            </div>
          )}

          <button
            onClick={runScan}
            className="w-full py-2 px-4 text-sm text-gray-600 border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors"
          >
            Re-scan
          </button>
        </>
      )}

      {!scanResults && !isScanning && (
        <div className="text-center py-10 text-gray-400">
          <p className="text-sm">Preparing scan...</p>
        </div>
      )}
    </div>
  );
}
