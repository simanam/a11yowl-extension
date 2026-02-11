export interface AxeViolation {
  id: string;
  impact: 'critical' | 'serious' | 'moderate' | 'minor';
  description: string;
  help: string;
  helpUrl: string;
  tags: string[];
  nodes: Array<{
    html: string;
    target: string[];
    failureSummary?: string;
  }>;
}

export interface A11yIssue {
  id: string;
  ruleId: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  description: string;
  help: string;
  helpUrl: string;
  wcagCriterion: string | null;
  wcagTags: string[];
  selector: string;
  html: string;
  failureSummary: string;
  confidence: number;
}

// Content → Background
export type ContentMessage =
  | { type: 'AXE_RESULTS'; violations: AxeViolation[]; passes: number }
  | { type: 'COLOR_PICKED'; hex: string }
  | { type: 'ELEMENT_CONTEXT'; html: string; selector: string }
  | { type: 'SCREEN_READER_NARRATION'; text: string; context?: string; direction?: string };

// Background → Content
export type BackgroundMessage =
  | { type: 'RUN_AXE' }
  | { type: 'HIGHLIGHT_ELEMENT'; selector: string; severity: string }
  | { type: 'CLEAR_HIGHLIGHTS' }
  | { type: 'APPLY_SIMULATION'; simulationType: string; intensity?: number }
  | { type: 'REMOVE_SIMULATION'; simulationType?: string }
  | { type: 'START_SCREEN_READER' }
  | { type: 'STOP_SCREEN_READER' }
  | { type: 'SR_NAVIGATE'; direction: 'next' | 'prev' }
  | { type: 'SR_SELECT' }
  | { type: 'SR_ESCAPE' }
  | { type: 'SR_SET_MUTED'; muted: boolean }
  | { type: 'SR_SET_SPEED'; rate: number }
  | { type: 'SR_SET_VOICE'; voiceName: string | null }
  | { type: 'SR_SET_HIDE_SCREEN'; hide: boolean }
  | { type: 'SR_GET_VOICES' }
  | { type: 'PICK_COLOR' }
  | { type: 'SHOW_LANDMARK_LABELS' }
  | { type: 'HIDE_LANDMARK_LABELS' }
  | { type: 'SHOW_HEADING_LABELS' }
  | { type: 'HIDE_HEADING_LABELS' }
  | { type: 'SHOW_FOCUS_INDICATORS' }
  | { type: 'HIDE_FOCUS_INDICATORS' }
  | { type: 'SHOW_IMAGE_LABELS' }
  | { type: 'HIDE_IMAGE_LABELS' };

// Side Panel → Background
export type PanelMessage =
  | { type: 'REQUEST_SCAN' }
  | { type: 'HIGHLIGHT_ISSUE'; selector: string; severity: string }
  | { type: 'CLEAR_HIGHLIGHTS' }
  | { type: 'TOGGLE_SIMULATION'; simulationType: string; enabled: boolean; intensity?: number }
  | { type: 'PICK_COLOR' }
  | { type: 'GET_AI_FIX'; issue: A11yIssue }
  | { type: 'GET_SUBSCRIPTION' }
  | { type: 'START_SCREEN_READER' }
  | { type: 'STOP_SCREEN_READER' }
  | { type: 'SR_NAVIGATE'; direction: 'next' | 'prev' }
  | { type: 'SR_SELECT' }
  | { type: 'SR_ESCAPE' }
  | { type: 'SR_SET_MUTED'; muted: boolean }
  | { type: 'SR_SET_SPEED'; rate: number }
  | { type: 'SR_SET_VOICE'; voiceName: string | null }
  | { type: 'SR_SET_HIDE_SCREEN'; hide: boolean }
  | { type: 'SR_GET_VOICES' }
  | { type: 'SCAN_IMAGES' }
  | { type: 'SCAN_HEADINGS' }
  | { type: 'SCAN_LANDMARKS' }
  | { type: 'SCAN_LINKS' }
  | { type: 'SCAN_FOCUS_ORDER' }
  | { type: 'SCAN_MOTION' }
  | { type: 'SHOW_LANDMARK_LABELS' }
  | { type: 'HIDE_LANDMARK_LABELS' }
  | { type: 'SHOW_HEADING_LABELS' }
  | { type: 'HIDE_HEADING_LABELS' }
  | { type: 'SHOW_FOCUS_INDICATORS' }
  | { type: 'HIDE_FOCUS_INDICATORS' }
  | { type: 'SHOW_IMAGE_LABELS' }
  | { type: 'HIDE_IMAGE_LABELS' };

export type ExtensionMessage = ContentMessage | BackgroundMessage | PanelMessage;

export interface ScanResults {
  issues: A11yIssue[];
  passes: number;
  score: number;
  scannedAt: string;
  url: string;
}

export interface Subscription {
  tier: 'free' | 'pro';
  expires_at: string | null;
  plan: 'monthly' | 'annual' | null;
  usage: {
    fixes_today: number;
    fixes_limit: number;
    alts_today: number;
    alts_limit: number;
  };
}
