const READER_HIGHLIGHT_CLASS = 'a11yowl-reader-highlight';
const OVERLAY_ID = 'a11yowl-reader-overlay';
let currentIndex = -1;
let readableElements: Element[] = [];
let isActive = false;
let isMuted = false;
let speechRate = 1.0;
let selectedVoiceName: string | null = null;
const CURTAIN_ID = 'a11yowl-screen-curtain';

export function startScreenReader(): void {
  if (isActive) return;
  isActive = true;
  isMuted = false;

  // Build list of readable elements (smart — skips hidden/collapsed)
  readableElements = buildReadableList();
  currentIndex = -1;

  // Small delay to let speechSynthesis voices load (Chrome lazy-loads them)
  setTimeout(() => {
    if (!isActive) return;

    // Announce page load with title
    const title = document.title || document.querySelector('h1')?.textContent?.trim() || 'Untitled page';
    announceToPanel(title, 'Page load');

    // Smart start: find skip link or main content, otherwise start at first element
    const startIdx = findSmartStartIndex();
    if (startIdx >= 0 && readableElements.length > 0) {
      currentIndex = startIdx;
      highlightCurrent();
      const el = readableElements[currentIndex];
      const announcement = buildAnnouncement(el);
      setTimeout(() => {
        if (!isActive) return;
        announceToPanel(announcement, getElementContext(el));
      }, 600);
    }
  }, 300);
}

export function stopScreenReader(): void {
  isActive = false;
  speechSynthesis.cancel();
  clearReaderHighlight();
  removeOverlay();
  removeCurtain();
  readableElements = [];
  currentIndex = -1;
}

export function srNavigate(direction: 'next' | 'prev'): void {
  if (!isActive || readableElements.length === 0) return;

  if (direction === 'next') {
    if (currentIndex < readableElements.length - 1) {
      currentIndex++;
    } else {
      announceToPanel('End of page', undefined, 'end');
      return;
    }
  } else {
    if (currentIndex > 0) {
      currentIndex--;
    } else {
      announceToPanel('Beginning of page', undefined, 'start');
      return;
    }
  }

  highlightCurrent();
  const el = readableElements[currentIndex];
  const announcement = buildAnnouncement(el);
  announceToPanel(announcement, getElementContext(el), direction);
}

export function srSelect(): void {
  if (!isActive || currentIndex < 0 || currentIndex >= readableElements.length) return;

  const el = readableElements[currentIndex] as HTMLElement;
  const tag = el.tagName.toLowerCase();
  const role = el.getAttribute('role');

  // Skip link activation — jump to target
  if (tag === 'a' && isSkipLink(el)) {
    const href = el.getAttribute('href') || '';
    const target = href.startsWith('#') ? document.getElementById(href.slice(1)) : null;
    if (target) {
      // Find the first readable element inside or after the target
      const targetIdx = readableElements.findIndex((e) =>
        target.contains(e) || target === e
      );
      if (targetIdx >= 0) {
        currentIndex = targetIdx;
        highlightCurrent();
        const targetEl = readableElements[currentIndex];
        announceToPanel(`Skipped to ${targetEl.tagName.toLowerCase()}`, getElementContext(targetEl), 'select');
        return;
      }
    }
    el.click();
    announceToPanel(`Activated skip link`, undefined, 'select');
    return;
  }

  // Button / link activation
  if (tag === 'a' || tag === 'button' || role === 'button' || role === 'link') {
    // Check if it toggles something (aria-expanded)
    const expanded = el.getAttribute('aria-expanded');
    el.click();

    if (expanded !== null) {
      // Re-build readable list after DOM may change
      setTimeout(() => {
        if (!isActive) return;
        const newExpanded = el.getAttribute('aria-expanded');
        const stateText = newExpanded === 'true' ? 'Expanded' : 'Collapsed';
        announceToPanel(`${stateText}, Button - ${el.textContent?.trim().slice(0, 80) || tag}`, 'Button', 'select');
        // Rebuild the element list since DOM may have changed
        rebuildFromCurrent(el);
      }, 200);
    } else {
      announceToPanel(`Activated: ${el.textContent?.trim().slice(0, 80) || tag}`, undefined, 'select');
    }
  } else if (tag === 'input' || tag === 'select' || tag === 'textarea') {
    el.focus();
    announceToPanel(`Focused: ${getFieldLabel(el) || tag}`, undefined, 'select');
  } else {
    const landmarkRole = role || getLandmarkRole(el);
    if (landmarkRole) {
      const label = el.getAttribute('aria-label') || '';
      announceToPanel(`Entered ${landmarkRole}${label ? ' - ' + label : ''}`, undefined, 'select');
    }
  }
}

export function srEscape(): void {
  if (!isActive) return;
  announceToPanel('Screen reader stopped');
  stopScreenReader();
}

export function srSetMuted(muted: boolean): void {
  isMuted = muted;
  if (muted) {
    speechSynthesis.cancel();
  }
}

export function srSetSpeed(rate: number): void {
  speechRate = Math.max(0.5, Math.min(2.0, rate));
}

export function srSetVoice(voiceName: string | null): void {
  selectedVoiceName = voiceName;
}

export function srSetHideScreen(hide: boolean): void {
  if (hide) {
    showCurtain();
  } else {
    removeCurtain();
  }
}

export function srGetVoices(): Array<{ name: string; lang: string }> {
  ensureVoices();
  return speechSynthesis.getVoices().map((v) => ({ name: v.name, lang: v.lang }));
}

// --- Smart start: find skip link or first meaningful element ---

function findSmartStartIndex(): number {
  if (readableElements.length === 0) return -1;

  // Look for a skip-to-main-content link as the first few elements
  for (let i = 0; i < Math.min(5, readableElements.length); i++) {
    const el = readableElements[i];
    if (isSkipLink(el as HTMLElement)) {
      return i; // Start at the skip link so user can activate it
    }
  }

  // Otherwise start at first element
  return 0;
}

function isSkipLink(el: Element): boolean {
  const tag = el.tagName.toLowerCase();
  if (tag !== 'a') return false;
  const href = el.getAttribute('href') || '';
  const text = (el.textContent || '').toLowerCase();
  // Common skip link patterns
  return (
    (href.startsWith('#') && (text.includes('skip') || text.includes('main content') || text.includes('jump to'))) ||
    href === '#main' || href === '#content' || href === '#main-content'
  );
}

// --- Internal helpers ---

function highlightCurrent(): void {
  clearReaderHighlight();
  removeOverlay();
  if (currentIndex >= 0 && currentIndex < readableElements.length) {
    const el = readableElements[currentIndex];
    el.classList.add(READER_HIGHLIGHT_CLASS);
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });

    // Create a floating overlay box that's more visible
    requestAnimationFrame(() => {
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) return; // hidden element

      const overlay = document.createElement('div');
      overlay.id = OVERLAY_ID;
      overlay.style.cssText = `
        position: fixed;
        top: ${rect.top - 4}px;
        left: ${rect.left - 4}px;
        width: ${rect.width + 8}px;
        height: ${rect.height + 8}px;
        border: 3px solid #5b4fcf;
        border-radius: 4px;
        box-shadow: 0 0 0 3px rgba(91, 79, 207, 0.25), 0 0 12px rgba(91, 79, 207, 0.3);
        pointer-events: none;
        z-index: 2147483646;
        transition: all 0.2s ease;
      `;
      document.body.appendChild(overlay);
    });
  }
}

function removeOverlay(): void {
  document.getElementById(OVERLAY_ID)?.remove();
}

function showCurtain(): void {
  if (document.getElementById(CURTAIN_ID)) return;
  const curtain = document.createElement('div');
  curtain.id = CURTAIN_ID;
  curtain.style.cssText = `
    position: fixed;
    inset: 0;
    background: #000;
    z-index: 2147483645;
    pointer-events: none;
  `;
  document.body.appendChild(curtain);
}

function removeCurtain(): void {
  document.getElementById(CURTAIN_ID)?.remove();
}

function announceToPanel(text: string, context?: string, direction?: string): void {
  if (!isMuted) {
    speak(text);
  }
  chrome.runtime.sendMessage({
    type: 'SCREEN_READER_NARRATION',
    text,
    context: context || undefined,
    direction: direction || undefined,
  }).catch(() => {});
}

function getElementContext(el: Element): string | undefined {
  const tag = el.tagName.toLowerCase();
  const role = el.getAttribute('role');

  // Check for expanded/collapsed state
  const expanded = el.getAttribute('aria-expanded');
  let statePrefix = '';
  if (expanded === 'true') statePrefix = 'Expanded, ';
  else if (expanded === 'false') statePrefix = 'Collapsed, ';

  const landmarkRole = role || getLandmarkRole(el);
  if (landmarkRole) return `${statePrefix}${landmarkRole}`;
  if (/^h[1-6]$/.test(tag)) return `Heading ${tag[1]}`;
  if (tag === 'a') return `${statePrefix}Link`;
  if (tag === 'button' || role === 'button') return `${statePrefix}Button`;
  if (tag === 'input') return `${(el as HTMLInputElement).type} input`;
  if (tag === 'select') return 'Select';
  if (tag === 'textarea') return 'Text area';
  if (tag === 'img') return 'Image';
  if (tag === 'li') return 'List item';
  return undefined;
}

function getLandmarkRole(el: Element): string | null {
  const tag = el.tagName.toLowerCase();
  const roleMap: Record<string, string> = {
    nav: 'navigation', main: 'main', header: 'banner',
    footer: 'contentinfo', aside: 'complementary',
  };
  return roleMap[tag] || null;
}

// --- Smart element filtering ---
// Key insight: real screen readers read meaningful content, not every DOM element.
// We skip: hidden elements, collapsed menu contents, decorative elements,
// and elements with no accessible text.

function isElementVisible(el: Element): boolean {
  const htmlEl = el as HTMLElement;

  // Check aria-hidden (inheritance handled by FILTER_REJECT in walker)
  if (el.getAttribute('aria-hidden') === 'true') return false;

  // Check computed style
  try {
    const style = getComputedStyle(htmlEl);
    if (style.display === 'none') return false;
    if (style.visibility === 'hidden') return false;
    if (style.opacity === '0') return false;
  } catch {
    return false;
  }

  // Check zero dimensions (but not for elements that are visually-hidden for a11y)
  const rect = htmlEl.getBoundingClientRect();
  if (rect.width === 0 && rect.height === 0) {
    // Exception: skip links and sr-only elements should still be read
    if (isSkipLink(el)) return true;
    const style = getComputedStyle(htmlEl);
    // Elements using clip/clip-path for sr-only are intentionally hidden visually but readable
    if (style.position === 'absolute' && (style.clip !== 'auto' || style.clipPath !== 'none')) {
      return true;
    }
    return false;
  }

  return true;
}

function hasAccessibleText(el: Element): boolean {
  const ariaLabel = el.getAttribute('aria-label');
  if (ariaLabel && ariaLabel.trim()) return true;

  const ariaLabelledBy = el.getAttribute('aria-labelledby');
  if (ariaLabelledBy) {
    const ref = document.getElementById(ariaLabelledBy);
    if (ref?.textContent?.trim()) return true;
  }

  const tag = el.tagName.toLowerCase();
  if (tag === 'img') {
    return el.hasAttribute('alt'); // even alt="" is meaningful (decorative)
  }
  if (tag === 'input') {
    return true; // inputs are always readable (we announce their type/label)
  }

  const text = el.textContent?.trim();
  return !!text && text.length > 0;
}

function buildReadableList(): Element[] {
  const elements: Element[] = [];
  const seen = new WeakSet<Element>();

  const walker = document.createTreeWalker(
    document.body,
    NodeFilter.SHOW_ELEMENT,
    {
      acceptNode(node) {
        const el = node as Element;

        // Skip our own UI
        if (el.id?.startsWith('a11yowl') || el.closest('[id^="a11yowl"]')) {
          return NodeFilter.FILTER_REJECT;
        }

        // Skip aria-hidden subtrees entirely
        if (el.getAttribute('aria-hidden') === 'true') {
          return NodeFilter.FILTER_REJECT;
        }

        // Skip display:none subtrees
        try {
          const style = getComputedStyle(el as HTMLElement);
          if (style.display === 'none') return NodeFilter.FILTER_REJECT;
          if (style.visibility === 'hidden') return NodeFilter.FILTER_REJECT;
        } catch {
          return NodeFilter.FILTER_REJECT;
        }

        // Check if element is inside a collapsed container (aria-expanded="false")
        // We only check the direct parent pattern, not ancestors (walker handles subtrees)
        const parentExpanded = el.parentElement?.getAttribute('aria-expanded');
        const parentRole = el.parentElement?.getAttribute('role');
        if (parentExpanded === 'false' && (
          parentRole === 'menu' || parentRole === 'listbox' ||
          parentRole === 'tree' || parentRole === 'dialog'
        )) {
          return NodeFilter.FILTER_REJECT;
        }

        const tag = el.tagName.toLowerCase();
        const role = el.getAttribute('role');

        // These elements are always meaningful to announce
        const isReadable =
          // Headings — always important
          /^h[1-6]$/.test(tag) ||
          // Interactive elements
          tag === 'a' || tag === 'button' || tag === 'input' ||
          tag === 'select' || tag === 'textarea' ||
          // Media
          tag === 'img' ||
          // Landmarks (announce entering/leaving regions)
          ['nav', 'main', 'header', 'footer', 'aside'].includes(tag) ||
          // ARIA roles
          ['button', 'link', 'navigation', 'main', 'banner', 'contentinfo',
           'complementary', 'search', 'region', 'tab', 'tabpanel',
           'menuitem', 'option', 'checkbox', 'radio', 'switch',
           'alert', 'status', 'dialog'].includes(role || '') ||
          // Elements with tabindex (intentionally focusable)
          (el.hasAttribute('tabindex') && el.getAttribute('tabindex') !== '-1');

        if (!isReadable) return NodeFilter.FILTER_SKIP;

        return NodeFilter.FILTER_ACCEPT;
      },
    },
  );

  let node: Node | null;
  while ((node = walker.nextNode())) {
    const el = node as Element;
    // Final visibility + text check
    if (!seen.has(el) && isElementVisible(el) && hasAccessibleText(el)) {
      seen.add(el);
      elements.push(el);
    }
  }

  return elements;
}

// After select (e.g., expanding a menu), rebuild the list preserving position
function rebuildFromCurrent(currentEl: Element): void {
  readableElements = buildReadableList();
  // Find the current element in the new list
  const newIdx = readableElements.indexOf(currentEl);
  if (newIdx >= 0) {
    currentIndex = newIdx;
  } else {
    // Element may have moved; find nearest
    currentIndex = Math.min(currentIndex, readableElements.length - 1);
  }
}

function buildAnnouncement(el: Element): string {
  const tag = el.tagName.toLowerCase();
  const role = el.getAttribute('role');
  const ariaLabel = el.getAttribute('aria-label');
  const expanded = el.getAttribute('aria-expanded');

  // Get the best text for this element (aria-label > direct text > child text)
  let text = ariaLabel || '';
  if (!text) {
    // For links/buttons, get only direct text content (not child element text)
    if (tag === 'a' || tag === 'button' || role === 'button' || role === 'link') {
      text = getDirectText(el).slice(0, 120);
    } else {
      text = el.textContent?.trim().slice(0, 200) || '';
    }
  }

  // State prefix (expanded/collapsed)
  let statePrefix = '';
  if (expanded === 'true') statePrefix = 'Expanded, ';
  else if (expanded === 'false') statePrefix = 'Collapsed, ';

  if (/^h[1-6]$/.test(tag)) {
    return `Heading level ${tag[1]} - ${text}`;
  }

  const landmarkRole = role || getLandmarkRole(el);
  if (landmarkRole && ['navigation', 'main', 'banner', 'contentinfo', 'complementary', 'search', 'region', 'form'].includes(landmarkRole)) {
    const label = ariaLabel || el.getAttribute('aria-labelledby') || '';
    const labelText = label ? ` - ${label}` : '';
    return `Entered ${landmarkRole}${labelText}`;
  }

  if (tag === 'a') {
    if (isSkipLink(el)) return `Skip link - ${text}`;
    return `${statePrefix}Link - ${text}`;
  }
  if (tag === 'button' || role === 'button') return `${statePrefix}Button - ${text}`;

  if (role === 'checkbox' || role === 'switch') {
    const checked = el.getAttribute('aria-checked');
    const state = checked === 'true' ? 'checked' : 'unchecked';
    return `${role}, ${state} - ${text}`;
  }
  if (role === 'radio') {
    const checked = el.getAttribute('aria-checked');
    const state = checked === 'true' ? 'selected' : 'unselected';
    return `Radio button, ${state} - ${text}`;
  }
  if (role === 'tab') {
    const selected = el.getAttribute('aria-selected');
    const state = selected === 'true' ? 'selected' : '';
    return `Tab${state ? ', ' + state : ''} - ${text}`;
  }
  if (role === 'menuitem') return `Menu item - ${text}`;

  if (tag === 'input') {
    const inputEl = el as HTMLInputElement;
    const type = inputEl.type;
    const label = getFieldLabel(el) || ariaLabel || '';
    if (type === 'checkbox') {
      return `Checkbox, ${inputEl.checked ? 'checked' : 'unchecked'} - ${label}`;
    }
    if (type === 'radio') {
      return `Radio button, ${inputEl.checked ? 'selected' : 'unselected'} - ${label}`;
    }
    return `${type} field - ${label}`;
  }

  if (tag === 'select') return `Select - ${getFieldLabel(el) || ariaLabel || ''}`;
  if (tag === 'textarea') return `Text area - ${getFieldLabel(el) || ariaLabel || ''}`;

  if (tag === 'img') {
    const alt = el.getAttribute('alt');
    if (alt === '') return 'Decorative image';
    return alt ? `Image - ${alt}` : 'Image (no alt text)';
  }

  return text || tag;
}

function getDirectText(el: Element): string {
  let text = '';
  for (const child of el.childNodes) {
    if (child.nodeType === Node.TEXT_NODE) {
      text += child.textContent || '';
    }
  }
  const trimmed = text.trim();
  // If no direct text, fall back to full textContent
  return trimmed || el.textContent?.trim() || '';
}

function getFieldLabel(el: Element): string {
  // aria-labelledby takes highest priority
  const labelledBy = el.getAttribute('aria-labelledby');
  if (labelledBy) {
    const ref = document.getElementById(labelledBy);
    if (ref?.textContent?.trim()) return ref.textContent.trim();
  }

  const id = el.getAttribute('id');
  if (id) {
    const label = document.querySelector(`label[for="${CSS.escape(id)}"]`);
    if (label) return label.textContent?.trim() || '';
  }
  const parentLabel = el.closest('label');
  return parentLabel?.textContent?.trim() || '';
}

// --- Speech synthesis ---

let voicesReady = false;

function ensureVoices(): void {
  if (voicesReady) return;
  const voices = speechSynthesis.getVoices();
  if (voices.length > 0) voicesReady = true;
}

if (typeof speechSynthesis !== 'undefined') {
  speechSynthesis.getVoices();
  speechSynthesis.addEventListener('voiceschanged', () => { voicesReady = true; });
}

function speak(text: string): void {
  ensureVoices();
  speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.rate = speechRate;
  utterance.pitch = 1.0;

  // Apply selected voice if set
  if (selectedVoiceName) {
    const voices = speechSynthesis.getVoices();
    const voice = voices.find((v) => v.name === selectedVoiceName);
    if (voice) utterance.voice = voice;
  }

  speechSynthesis.speak(utterance);
  setTimeout(() => {
    if (speechSynthesis.paused) speechSynthesis.resume();
  }, 100);
}

function clearReaderHighlight(): void {
  document.querySelectorAll(`.${READER_HIGHLIGHT_CLASS}`).forEach((el) => {
    el.classList.remove(READER_HIGHLIGHT_CLASS);
  });
}
