export const SEVERITY_WEIGHTS: Record<string, number> = {
  critical: 25,
  high: 15,
  medium: 5,
  low: 2,
};

export const WCAG_THRESHOLDS = {
  AA_NORMAL: 4.5,
  AA_LARGE: 3.0,
  AAA_NORMAL: 7.0,
  AAA_LARGE: 4.5,
  UI_COMPONENT: 3.0,
} as const;

export const SEVERITY_COLORS: Record<string, string> = {
  critical: '#dc2626',
  high: '#ea580c',
  medium: '#d97706',
  low: '#2563eb',
};

export const API_URL = import.meta.env.VITE_API_URL || 'https://api.a11yowl.ai';
export const CLERK_PUBLISHABLE_KEY = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY || '';

export const BRAND = {
  accent: '#c93a30',
  accentHover: '#a83228',
  name: 'A11yOwl',
} as const;

export function calculateScore(
  issues: Array<{ severity: string; confidence?: number }>,
  passes: number,
): number {
  if (passes === 0 && issues.length === 0) return 100;

  // Base score: pass ratio (passes / total checks)
  const totalChecks = passes + issues.length;
  const passRatio = passes / totalChecks;

  // Penalty: critical and high issues reduce the score more
  // Each critical costs 5 points, high 3, medium 1, low 0.5
  const penalty = issues.reduce((sum, issue) => {
    const weights: Record<string, number> = { critical: 5, high: 3, medium: 1, low: 0.5 };
    return sum + (weights[issue.severity] || 0.5);
  }, 0);

  // Score = pass ratio * 100, minus penalty, clamped to 0-100
  const raw = passRatio * 100 - penalty;
  return Math.max(0, Math.min(100, Math.round(raw)));
}
