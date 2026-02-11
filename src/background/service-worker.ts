import type { ExtensionMessage } from '../lib/types.ts';

// Open side panel when extension icon is clicked
chrome.sidePanel
  .setPanelBehavior({ openPanelOnActionClick: true })
  .catch(console.error);

// Message router: relay messages between side panel and content scripts
chrome.runtime.onMessage.addListener(
  (message: ExtensionMessage, sender, sendResponse) => {
    handleMessage(message, sender).then(sendResponse).catch(console.error);
    return true; // keep the message channel open for async response
  },
);

// --- Ensure content script is injected ---
// Tabs open before extension install/update won't have the content script.
// This helper injects it on-demand if chrome.tabs.sendMessage fails.

function getContentScriptFiles(): { js: string[]; css: string[] } {
  const manifest = chrome.runtime.getManifest();
  const cs = manifest.content_scripts?.[0];
  return {
    js: cs?.js ?? [],
    css: cs?.css ?? [],
  };
}

async function ensureContentScript(tabId: number): Promise<void> {
  try {
    // Ping the content script to see if it's alive
    await chrome.tabs.sendMessage(tabId, { type: '__PING__' });
  } catch {
    // Content script not present — inject it programmatically
    const { js, css } = getContentScriptFiles();
    if (js.length > 0) {
      await chrome.scripting.executeScript({
        target: { tabId },
        files: js,
      }).catch(() => {});
    }
    if (css.length > 0) {
      await chrome.scripting.insertCSS({
        target: { tabId },
        files: css,
      }).catch(() => {});
    }
  }
}

async function sendToTab(tabId: number, message: unknown): Promise<unknown> {
  try {
    return await chrome.tabs.sendMessage(tabId, message);
  } catch {
    // Content script not present — inject and retry
    await ensureContentScript(tabId);
    // Small delay for the script to initialize
    await new Promise((r) => setTimeout(r, 100));
    return chrome.tabs.sendMessage(tabId, message);
  }
}

async function handleMessage(
  message: ExtensionMessage,
  sender: chrome.runtime.MessageSender,
): Promise<unknown> {
  switch (message.type) {
    // Panel requests a scan → forward to content script
    case 'REQUEST_SCAN': {
      const tab = await getActiveTab();
      if (!tab?.id) return { error: 'No active tab' };
      return sendToTab(tab.id, { type: 'RUN_AXE' });
    }

    // Panel wants to highlight an issue on the page
    case 'HIGHLIGHT_ISSUE': {
      const tab = await getActiveTab();
      if (!tab?.id) return;
      return sendToTab(tab.id, {
        type: 'HIGHLIGHT_ELEMENT',
        selector: message.selector,
        severity: message.severity,
      });
    }

    // Panel wants to clear all highlights
    case 'CLEAR_HIGHLIGHTS': {
      const tab = await getActiveTab();
      if (!tab?.id) return;
      return sendToTab(tab.id, { type: 'CLEAR_HIGHLIGHTS' });
    }

    // Panel toggles a simulation
    case 'TOGGLE_SIMULATION': {
      const tab = await getActiveTab();
      if (!tab?.id) return;
      if (message.enabled) {
        return sendToTab(tab.id, {
          type: 'APPLY_SIMULATION',
          simulationType: message.simulationType,
          intensity: message.intensity,
        });
      } else {
        return sendToTab(tab.id, {
          type: 'REMOVE_SIMULATION',
          simulationType: message.simulationType,
        });
      }
    }

    // Panel requests color picker
    case 'PICK_COLOR': {
      const tab = await getActiveTab();
      if (!tab?.id) return;
      return sendToTab(tab.id, { type: 'PICK_COLOR' });
    }

    // Panel toggles screen reader
    case 'START_SCREEN_READER':
    case 'STOP_SCREEN_READER': {
      const tab = await getActiveTab();
      if (!tab?.id) return;
      return sendToTab(tab.id, { type: message.type });
    }

    // Screen reader navigation commands
    case 'SR_NAVIGATE': {
      const tab = await getActiveTab();
      if (!tab?.id) return;
      return sendToTab(tab.id, { type: 'SR_NAVIGATE', direction: message.direction });
    }

    case 'SR_SELECT': {
      const tab = await getActiveTab();
      if (!tab?.id) return;
      return sendToTab(tab.id, { type: 'SR_SELECT' });
    }

    case 'SR_ESCAPE': {
      const tab = await getActiveTab();
      if (!tab?.id) return;
      return sendToTab(tab.id, { type: 'SR_ESCAPE' });
    }

    case 'SR_SET_MUTED': {
      const tab = await getActiveTab();
      if (!tab?.id) return;
      return sendToTab(tab.id, { type: 'SR_SET_MUTED', muted: message.muted });
    }

    case 'SR_SET_SPEED': {
      const tab = await getActiveTab();
      if (!tab?.id) return;
      return sendToTab(tab.id, { type: 'SR_SET_SPEED', rate: message.rate });
    }

    case 'SR_SET_VOICE': {
      const tab = await getActiveTab();
      if (!tab?.id) return;
      return sendToTab(tab.id, { type: 'SR_SET_VOICE', voiceName: message.voiceName });
    }

    case 'SR_SET_HIDE_SCREEN': {
      const tab = await getActiveTab();
      if (!tab?.id) return;
      return sendToTab(tab.id, { type: 'SR_SET_HIDE_SCREEN', hide: message.hide });
    }

    case 'SR_GET_VOICES': {
      const tab = await getActiveTab();
      if (!tab?.id) return { voices: [] };
      return sendToTab(tab.id, { type: 'SR_GET_VOICES' });
    }

    // Content script sends narration → forward to side panel (no-op, panel listens via onMessage)
    case 'SCREEN_READER_NARRATION': {
      return { received: true };
    }

    // Content script sends axe results → store in session and forward
    case 'AXE_RESULTS': {
      await chrome.storage.session.set({
        lastScan: {
          violations: message.violations,
          passes: message.passes,
          tabId: sender.tab?.id,
          url: sender.tab?.url,
          timestamp: Date.now(),
        },
      });
      return { received: true };
    }

    // Content script sends a picked color
    case 'COLOR_PICKED': {
      return { hex: message.hex };
    }

    // Page scanning tools — run via chrome.scripting.executeScript
    case 'SCAN_IMAGES': {
      const tab = await getActiveTab();
      if (!tab?.id) return { items: [] };
      const results = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: () => Array.from(document.querySelectorAll('img')).map((img) => {
          const hasAttr = img.hasAttribute('alt');
          const altVal = img.alt;
          const trimmed = altVal.trim();
          // Categorise: missing (no alt attribute), decorative (alt=""), or has alt text
          let category: 'missing' | 'decorative' | 'alt-text' = 'missing';
          if (hasAttr && trimmed.length === 0) category = 'decorative';
          else if (hasAttr && trimmed.length > 0) category = 'alt-text';
          return {
            src: img.src,
            alt: altVal || '',
            selector: img.id ? `#${img.id}` : img.className ? `img.${img.className.split(' ')[0]}` : 'img',
            hasAlt: hasAttr && trimmed.length > 0,
            category,
            width: img.naturalWidth,
            height: img.naturalHeight,
            role: img.getAttribute('role') || '',
            ariaHidden: img.getAttribute('aria-hidden') === 'true',
          };
        }),
      });
      return { items: results?.[0]?.result || [] };
    }

    case 'SCAN_HEADINGS': {
      const tab = await getActiveTab();
      if (!tab?.id) return { items: [] };
      const results = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: () => Array.from(document.querySelectorAll('h1, h2, h3, h4, h5, h6')).map((el) => ({
          level: parseInt(el.tagName[1]),
          text: (el.textContent?.trim() || '').slice(0, 120),
          selector: el.id ? `#${el.id}` : el.tagName.toLowerCase(),
        })),
      });
      return { items: results?.[0]?.result || [] };
    }

    case 'SCAN_LANDMARKS': {
      const tab = await getActiveTab();
      if (!tab?.id) return { items: [] };
      const results = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: () => {
          const roleMap: Record<string, string> = {
            HEADER: 'banner', FOOTER: 'contentinfo', NAV: 'navigation',
            MAIN: 'main', ASIDE: 'complementary', SECTION: 'region',
            FORM: 'form', SEARCH: 'search',
          };
          return Array.from(document.querySelectorAll(
            'header, footer, nav, main, aside, section[aria-label], section[aria-labelledby], form[aria-label], [role="banner"], [role="contentinfo"], [role="navigation"], [role="main"], [role="complementary"], [role="search"], [role="region"], [role="form"]'
          )).map((el) => ({
            role: el.getAttribute('role') || roleMap[el.tagName] || el.tagName.toLowerCase(),
            tag: el.tagName.toLowerCase(),
            label: el.getAttribute('aria-label') || el.getAttribute('aria-labelledby') || '',
            selector: el.id ? `#${el.id}` : el.tagName.toLowerCase(),
          }));
        },
      });
      return { items: results?.[0]?.result || [] };
    }

    case 'SCAN_LINKS': {
      const tab = await getActiveTab();
      if (!tab?.id) return { items: [] };
      const results = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: () => Array.from(document.querySelectorAll('a[href]')).map((a) => {
          const anchor = a as HTMLAnchorElement;
          const text = (a.textContent?.trim() || a.getAttribute('aria-label') || '').slice(0, 100);
          return {
            text,
            href: anchor.href,
            selector: a.id ? `#${a.id}` : `a[href="${anchor.getAttribute('href')}"]`,
            hasText: text.length > 0,
            isExternal: anchor.hostname !== window.location.hostname,
          };
        }),
      });
      return { items: results?.[0]?.result || [] };
    }

    case 'SCAN_FOCUS_ORDER': {
      const tab = await getActiveTab();
      if (!tab?.id) return { items: [] };
      const results = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: () => Array.from(document.querySelectorAll(
          'a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"])'
        )).map((el, i) => ({
          tag: el.tagName.toLowerCase(),
          text: (el.textContent?.trim() || el.getAttribute('aria-label') || '').slice(0, 80),
          selector: el.id ? `#${el.id}` : `${el.tagName.toLowerCase()}`,
          tabIndex: (el as HTMLElement).tabIndex,
          index: i + 1,
        })),
      });
      return { items: results?.[0]?.result || [] };
    }

    case 'SCAN_MOTION': {
      const tab = await getActiveTab();
      if (!tab?.id) return { items: [], hasReducedMotionRules: false };
      const results = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: () => {
          // Check if any stylesheet has @media (prefers-reduced-motion) rules
          let hasReducedMotionRules = false;
          try {
            for (const sheet of document.styleSheets) {
              try {
                for (const rule of sheet.cssRules) {
                  if (rule instanceof CSSMediaRule &&
                      rule.conditionText?.includes('prefers-reduced-motion')) {
                    hasReducedMotionRules = true;
                    break;
                  }
                }
              } catch { /* cross-origin sheet */ }
              if (hasReducedMotionRules) break;
            }
          } catch { /* no access */ }

          // Find elements with active animations or transitions
          const animated: Array<{
            selector: string;
            tag: string;
            text: string;
            animationType: 'animation' | 'transition';
            name: string;
            duration: string;
          }> = [];

          const all = document.querySelectorAll('*');
          all.forEach((el) => {
            const cs = getComputedStyle(el);
            const animName = cs.animationName;
            const animDur = cs.animationDuration;
            const transDur = cs.transitionDuration;

            if (animName && animName !== 'none' && animDur !== '0s') {
              animated.push({
                selector: el.id ? `#${el.id}` : el.className ? `${el.tagName.toLowerCase()}.${String(el.className).split(' ')[0]}` : el.tagName.toLowerCase(),
                tag: el.tagName.toLowerCase(),
                text: (el.textContent?.trim() || '').slice(0, 60),
                animationType: 'animation',
                name: animName,
                duration: animDur,
              });
            }
            if (transDur && transDur !== '0s' && transDur !== '0s, 0s') {
              // Only include meaningful transitions (not inherited defaults)
              const transProperty = cs.transitionProperty;
              if (transProperty !== 'all' && transProperty !== 'none') {
                animated.push({
                  selector: el.id ? `#${el.id}` : el.tagName.toLowerCase(),
                  tag: el.tagName.toLowerCase(),
                  text: (el.textContent?.trim() || '').slice(0, 60),
                  animationType: 'transition',
                  name: transProperty,
                  duration: transDur,
                });
              }
            }
          });

          // Also check for autoplay videos
          document.querySelectorAll('video[autoplay]').forEach((v) => {
            animated.push({
              selector: v.id ? `#${v.id}` : 'video',
              tag: 'video',
              text: 'Autoplay video',
              animationType: 'animation',
              name: 'autoplay',
              duration: 'continuous',
            });
          });

          return { items: animated.slice(0, 50), hasReducedMotionRules };
        },
      });
      const result = results?.[0]?.result || { items: [], hasReducedMotionRules: false };
      return result;
    }

    // Overlays → forward to content script (with auto-inject)
    case 'SHOW_LANDMARK_LABELS':
    case 'HIDE_LANDMARK_LABELS':
    case 'SHOW_HEADING_LABELS':
    case 'HIDE_HEADING_LABELS':
    case 'SHOW_FOCUS_INDICATORS':
    case 'HIDE_FOCUS_INDICATORS':
    case 'SHOW_IMAGE_LABELS':
    case 'HIDE_IMAGE_LABELS': {
      const tab = await getActiveTab();
      if (!tab?.id) return;
      return sendToTab(tab.id, { type: message.type });
    }

    default:
      return { error: 'Unknown message type' };
  }
}

async function getActiveTab(): Promise<chrome.tabs.Tab | undefined> {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab;
}
