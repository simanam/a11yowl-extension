import { useState, useEffect, useCallback } from 'react';
import type { A11yIssue, AxeViolation, ScanResults } from '../../lib/types.ts';
import { calculateScore } from '../../lib/constants.ts';

// Map axe impact levels to A11yOwl severity
function mapSeverity(impact: string): A11yIssue['severity'] {
  switch (impact) {
    case 'critical': return 'critical';
    case 'serious': return 'high';
    case 'moderate': return 'medium';
    default: return 'low';
  }
}

// Extract WCAG criterion from axe tags (e.g., "wcag143" → "1.4.3")
function extractWCAG(tags: string[]): string | null {
  for (const tag of tags) {
    const match = tag.match(/^wcag(\d)(\d)(\d+)$/);
    if (match) return `${match[1]}.${match[2]}.${match[3]}`;
  }
  return null;
}

function violationsToIssues(violations: AxeViolation[]): A11yIssue[] {
  const issues: A11yIssue[] = [];

  for (const violation of violations) {
    for (let i = 0; i < violation.nodes.length; i++) {
      const node = violation.nodes[i];
      issues.push({
        id: `${violation.id}-${i}`,
        ruleId: violation.id,
        severity: mapSeverity(violation.impact),
        description: violation.description,
        help: violation.help,
        helpUrl: violation.helpUrl,
        wcagCriterion: extractWCAG(violation.tags),
        wcagTags: violation.tags,
        selector: node.target[0] || '',
        html: node.html,
        failureSummary: node.failureSummary || '',
        confidence: 1.0,
      });
    }
  }

  // Sort by severity: critical → high → medium → low
  const order = { critical: 0, high: 1, medium: 2, low: 3 };
  issues.sort((a, b) => order[a.severity] - order[b.severity]);

  return issues;
}

export function useAxeResults() {
  const [scanResults, setScanResults] = useState<ScanResults | null>(null);
  const [isScanning, setIsScanning] = useState(false);

  // Listen for axe results from the service worker
  useEffect(() => {
    const listener = (message: { type: string; violations?: AxeViolation[]; passes?: number }) => {
      if (message.type === 'AXE_RESULTS' && message.violations) {
        const issues = violationsToIssues(message.violations);
        const passes = message.passes ?? 0;
        setScanResults({
          issues,
          passes,
          score: calculateScore(issues, passes),
          scannedAt: new Date().toISOString(),
          url: '',
        });
        setIsScanning(false);
      }
    };

    chrome.runtime.onMessage.addListener(listener);
    return () => chrome.runtime.onMessage.removeListener(listener);
  }, []);

  const runScan = useCallback(() => {
    setIsScanning(true);
    chrome.runtime.sendMessage({ type: 'REQUEST_SCAN' }).catch(() => setIsScanning(false));
  }, []);

  const exportCSV = useCallback(() => {
    if (!scanResults) return;
    const header = 'Rule,Description,Selector,Severity,WCAG Criterion';
    const rows = scanResults.issues.map((i) =>
      `"${i.ruleId}","${i.description.replace(/"/g, '""')}","${i.selector}","${i.severity}","${i.wcagCriterion || ''}"`
    );
    navigator.clipboard.writeText([header, ...rows].join('\n'));
  }, [scanResults]);

  const exportJSON = useCallback(() => {
    if (!scanResults) return;
    navigator.clipboard.writeText(JSON.stringify(scanResults.issues, null, 2));
  }, [scanResults]);

  return { scanResults, isScanning, runScan, exportCSV, exportJSON };
}
