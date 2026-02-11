import type { BackgroundMessage } from '../lib/types.ts';
import './styles.css';

// Listen for messages from the service worker
chrome.runtime.onMessage.addListener(
  (message: BackgroundMessage | { type: '__PING__' }, _sender, sendResponse) => {
    handleMessage(message).then(sendResponse).catch(console.error);
    return true;
  },
);

async function handleMessage(message: BackgroundMessage | { type: '__PING__' }): Promise<unknown> {
  switch (message.type) {
    case '__PING__':
      return { pong: true };
    case 'RUN_AXE':
      return runAxeScan();
    case 'HIGHLIGHT_ELEMENT':
      highlightElement(message.selector, message.severity);
      return { ok: true };
    case 'CLEAR_HIGHLIGHTS':
      clearHighlights();
      return { ok: true };
    case 'APPLY_SIMULATION':
      (await import('./simulators.ts')).applySimulation(message.simulationType, message.intensity);
      return { ok: true };
    case 'REMOVE_SIMULATION':
      (await import('./simulators.ts')).removeSimulation(message.simulationType);
      return { ok: true };
    case 'PICK_COLOR':
      return pickColor();
    case 'START_SCREEN_READER':
      (await import('./screen-reader.ts')).startScreenReader();
      return { ok: true };
    case 'STOP_SCREEN_READER':
      (await import('./screen-reader.ts')).stopScreenReader();
      return { ok: true };
    case 'SR_NAVIGATE':
      (await import('./screen-reader.ts')).srNavigate(message.direction);
      return { ok: true };
    case 'SR_SELECT':
      (await import('./screen-reader.ts')).srSelect();
      return { ok: true };
    case 'SR_ESCAPE':
      (await import('./screen-reader.ts')).srEscape();
      return { ok: true };
    case 'SR_SET_MUTED':
      (await import('./screen-reader.ts')).srSetMuted(message.muted);
      return { ok: true };
    case 'SR_SET_SPEED':
      (await import('./screen-reader.ts')).srSetSpeed(message.rate);
      return { ok: true };
    case 'SR_SET_VOICE':
      (await import('./screen-reader.ts')).srSetVoice(message.voiceName);
      return { ok: true };
    case 'SR_SET_HIDE_SCREEN':
      (await import('./screen-reader.ts')).srSetHideScreen(message.hide);
      return { ok: true };
    case 'SR_GET_VOICES':
      return { voices: (await import('./screen-reader.ts')).srGetVoices() };
    case 'SHOW_LANDMARK_LABELS':
      (await import('./overlays.ts')).showLandmarkLabels();
      return { ok: true };
    case 'HIDE_LANDMARK_LABELS':
      (await import('./overlays.ts')).hideLandmarkLabels();
      return { ok: true };
    case 'SHOW_HEADING_LABELS':
      (await import('./overlays.ts')).showHeadingLabels();
      return { ok: true };
    case 'HIDE_HEADING_LABELS':
      (await import('./overlays.ts')).hideHeadingLabels();
      return { ok: true };
    case 'SHOW_FOCUS_INDICATORS':
      (await import('./overlays.ts')).showFocusIndicators();
      return { ok: true };
    case 'HIDE_FOCUS_INDICATORS':
      (await import('./overlays.ts')).hideFocusIndicators();
      return { ok: true };
    case 'SHOW_IMAGE_LABELS':
      (await import('./overlays.ts')).showImageLabels();
      return { ok: true };
    case 'HIDE_IMAGE_LABELS':
      (await import('./overlays.ts')).hideImageLabels();
      return { ok: true };
    default:
      return { error: 'Unknown message type' };
  }
}

// Lazy-load axe-core only when scan is triggered (~300KB)
async function runAxeScan(): Promise<unknown> {
  try {
    const axe = await import('axe-core');
    const results = await axe.default.run(document, {
      runOnly: {
        type: 'tag',
        values: [
          'wcag2a', 'wcag2aa', 'wcag2aaa',
          'wcag21a', 'wcag21aa', 'wcag21aaa',
          'wcag22a', 'wcag22aa',
          'best-practice',
        ],
      },
    });

    const response = {
      type: 'AXE_RESULTS' as const,
      violations: results.violations,
      passes: results.passes.length,
    };

    // Send results to service worker (which stores & forwards to side panel)
    chrome.runtime.sendMessage(response);

    return response;
  } catch (error) {
    console.error('[A11yOwl] axe-core scan failed:', error);
    return { error: String(error) };
  }
}

// --- Highlighter ---

const HIGHLIGHT_CLASS = 'a11yowl-highlight';

function highlightElement(selector: string, severity: string): void {
  clearHighlights();

  try {
    const el = document.querySelector(selector);
    if (!el) return;

    el.classList.add(HIGHLIGHT_CLASS, `a11yowl-severity-${severity}`);
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  } catch {
    // Invalid selector — skip silently
  }
}

function clearHighlights(): void {
  document
    .querySelectorAll(`.${HIGHLIGHT_CLASS}`)
    .forEach((el) => {
      el.classList.remove(
        HIGHLIGHT_CLASS,
        'a11yowl-severity-critical',
        'a11yowl-severity-high',
        'a11yowl-severity-medium',
        'a11yowl-severity-low',
      );
    });
}

// --- Color Picker (EyeDropper API) ---

async function pickColor(): Promise<{ hex: string } | { error: string }> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const eyeDropper = new (window as any).EyeDropper();
    const result = await eyeDropper.open();
    const hex: string = result.sRGBHex;
    chrome.runtime.sendMessage({ type: 'COLOR_PICKED', hex });
    return { hex };
  } catch {
    return { error: 'EyeDropper cancelled or unsupported' };
  }
}
