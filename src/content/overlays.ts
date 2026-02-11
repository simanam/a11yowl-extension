// On-page visual overlays for landmarks, headings, images, and focus order

const OVERLAY_CONTAINER_ID = 'a11yowl-overlays';
const LANDMARK_CLASS = 'a11yowl-landmark-overlay';
const HEADING_CLASS = 'a11yowl-heading-overlay';
const IMAGE_CLASS = 'a11yowl-image-overlay';
const FOCUS_CLASS = 'a11yowl-focus-overlay';

// Role → color mapping for landmark labels
const ROLE_COLORS: Record<string, { bg: string; border: string; text: string }> = {
  banner: { bg: '#fef2f2', border: '#ef4444', text: '#dc2626' },
  navigation: { bg: '#f0fdf4', border: '#22c55e', text: '#16a34a' },
  main: { bg: '#eff6ff', border: '#3b82f6', text: '#2563eb' },
  contentinfo: { bg: '#faf5ff', border: '#a855f7', text: '#9333ea' },
  complementary: { bg: '#fffbeb', border: '#f59e0b', text: '#d97706' },
  search: { bg: '#fdf2f8', border: '#ec4899', text: '#db2777' },
  region: { bg: '#f0fdfa', border: '#14b8a6', text: '#0d9488' },
  form: { bg: '#fff7ed', border: '#f97316', text: '#ea580c' },
};

const DEFAULT_COLOR = { bg: '#f3f4f6', border: '#6b7280', text: '#4b5563' };

function getOrCreateContainer(): HTMLDivElement {
  let container = document.getElementById(OVERLAY_CONTAINER_ID) as HTMLDivElement | null;
  if (!container) {
    container = document.createElement('div');
    container.id = OVERLAY_CONTAINER_ID;
    container.style.cssText = 'position:absolute;top:0;left:0;width:0;height:0;overflow:visible;pointer-events:none;z-index:2147483645;';
    document.body.appendChild(container);
  }
  return container;
}

function removeByClass(cls: string): void {
  document.querySelectorAll(`.${cls}`).forEach((el) => el.remove());
}

// --- Landmark Labels ---

const LANDMARK_SELECTOR = 'header, footer, nav, main, aside, section[aria-label], section[aria-labelledby], form[aria-label], [role="banner"], [role="contentinfo"], [role="navigation"], [role="main"], [role="complementary"], [role="search"], [role="region"], [role="form"]';

const ROLE_MAP: Record<string, string> = {
  HEADER: 'banner',
  FOOTER: 'contentinfo',
  NAV: 'navigation',
  MAIN: 'main',
  ASIDE: 'complementary',
  SECTION: 'region',
  FORM: 'form',
  SEARCH: 'search',
};

export function showLandmarkLabels(): void {
  hideLandmarkLabels();
  const container = getOrCreateContainer();

  const elements = document.querySelectorAll(LANDMARK_SELECTOR);

  elements.forEach((el) => {
    const role = el.getAttribute('role') || ROLE_MAP[el.tagName] || el.tagName.toLowerCase();
    const label = el.getAttribute('aria-label') || '';
    const colors = ROLE_COLORS[role] || DEFAULT_COLOR;
    const rect = el.getBoundingClientRect();

    // Dashed border overlay
    const overlay = document.createElement('div');
    overlay.className = LANDMARK_CLASS;
    overlay.style.cssText = `
      position: absolute;
      top: ${rect.top + window.scrollY}px;
      left: ${rect.left + window.scrollX}px;
      width: ${rect.width}px;
      height: ${rect.height}px;
      border: 2px dashed ${colors.border};
      background: ${colors.bg}33;
      pointer-events: none;
      box-sizing: border-box;
      z-index: 2147483645;
    `;

    // Role badge at top-left
    const badge = document.createElement('div');
    badge.className = LANDMARK_CLASS;
    badge.style.cssText = `
      position: absolute;
      top: -1px;
      left: -1px;
      background: ${colors.border};
      color: white;
      font-size: 11px;
      font-weight: 600;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      padding: 2px 8px;
      border-radius: 0 0 4px 0;
      white-space: nowrap;
      pointer-events: none;
      line-height: 1.4;
    `;
    badge.textContent = label ? `${role}: ${label}` : role;

    overlay.appendChild(badge);
    container.appendChild(overlay);
  });
}

export function hideLandmarkLabels(): void {
  removeByClass(LANDMARK_CLASS);
}

// --- Heading Labels ---

const HEADING_COLORS: Record<number, { bg: string; badge: string }> = {
  1: { bg: '#c93a30', badge: '#c93a30' },
  2: { bg: '#16a34a', badge: '#16a34a' },
  3: { bg: '#7c3aed', badge: '#7c3aed' },
  4: { bg: '#2563eb', badge: '#2563eb' },
  5: { bg: '#d97706', badge: '#d97706' },
  6: { bg: '#6b7280', badge: '#6b7280' },
};

export function showHeadingLabels(): void {
  hideHeadingLabels();
  const container = getOrCreateContainer();

  const elements = document.querySelectorAll('h1, h2, h3, h4, h5, h6');

  elements.forEach((el) => {
    const level = parseInt(el.tagName[1]);
    const colors = HEADING_COLORS[level] || HEADING_COLORS[6];
    const rect = el.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    // Badge positioned at the top-left of the heading
    const badge = document.createElement('div');
    badge.className = HEADING_CLASS;
    badge.style.cssText = `
      position: absolute;
      top: ${rect.top + window.scrollY - 2}px;
      left: ${rect.left + window.scrollX - 32}px;
      width: 26px;
      height: 22px;
      background: ${colors.badge};
      color: white;
      font-size: 11px;
      font-weight: 700;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      border-radius: 4px;
      display: flex;
      align-items: center;
      justify-content: center;
      pointer-events: none;
      z-index: 2147483646;
      box-shadow: 0 1px 3px rgba(0,0,0,0.2);
      line-height: 1;
    `;
    badge.textContent = `H${level}`;

    container.appendChild(badge);
  });
}

export function hideHeadingLabels(): void {
  removeByClass(HEADING_CLASS);
}

// --- Image Alt Text Labels ---

export function showImageLabels(): void {
  hideImageLabels();
  const container = getOrCreateContainer();

  const images = document.querySelectorAll('img');

  images.forEach((img) => {
    const rect = img.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const hasAttr = img.hasAttribute('alt');
    const altVal = img.alt.trim();

    let label: string;
    let bgColor: string;
    if (!hasAttr) {
      label = 'Missing alt';
      bgColor = '#dc2626'; // red
    } else if (altVal.length === 0) {
      label = 'Decorative';
      bgColor = '#d97706'; // amber
    } else {
      label = altVal.length > 40 ? altVal.slice(0, 37) + '...' : altVal;
      bgColor = '#16a34a'; // green
    }

    // Border around image
    const outline = document.createElement('div');
    outline.className = IMAGE_CLASS;
    outline.style.cssText = `
      position: absolute;
      top: ${rect.top + window.scrollY - 2}px;
      left: ${rect.left + window.scrollX - 2}px;
      width: ${rect.width + 4}px;
      height: ${rect.height + 4}px;
      border: 2px solid ${bgColor};
      pointer-events: none;
      box-sizing: border-box;
      z-index: 2147483645;
    `;

    // Badge at top-left
    const badge = document.createElement('div');
    badge.className = IMAGE_CLASS;
    badge.style.cssText = `
      position: absolute;
      top: -1px;
      left: -1px;
      background: ${bgColor};
      color: white;
      font-size: 10px;
      font-weight: 600;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      padding: 2px 6px;
      border-radius: 0 0 4px 0;
      white-space: nowrap;
      max-width: ${Math.max(rect.width, 120)}px;
      overflow: hidden;
      text-overflow: ellipsis;
      pointer-events: none;
      line-height: 1.4;
    `;
    badge.textContent = label;

    outline.appendChild(badge);
    container.appendChild(outline);
  });
}

export function hideImageLabels(): void {
  removeByClass(IMAGE_CLASS);
}

// --- Focus Order Indicators ---

const FOCUS_SELECTOR = 'a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"])';

export function showFocusIndicators(): void {
  hideFocusIndicators();
  const container = getOrCreateContainer();

  const elements = document.querySelectorAll(FOCUS_SELECTOR);

  // Collect visible element positions first
  const points: { x: number; y: number; rect: DOMRect; index: number }[] = [];

  elements.forEach((el, i) => {
    const htmlEl = el as HTMLElement;
    const rect = htmlEl.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    if (htmlEl.offsetParent === null && htmlEl.style.position !== 'fixed') return;

    const x = rect.left + window.scrollX - 10 + 11; // center of the circle
    const y = rect.top + window.scrollY - 10 + 11;
    points.push({ x, y, rect, index: i + 1 });
  });

  // Draw connecting lines between consecutive points using SVG
  if (points.length > 1) {
    const pageH = Math.max(document.body.scrollHeight, document.documentElement.scrollHeight);
    const pageW = Math.max(document.body.scrollWidth, document.documentElement.scrollWidth);

    const svgNS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNS, 'svg');
    svg.classList.add(FOCUS_CLASS);
    svg.setAttribute('width', String(pageW));
    svg.setAttribute('height', String(pageH));
    svg.style.cssText = `
      position: absolute;
      top: 0;
      left: 0;
      pointer-events: none;
      z-index: 2147483644;
      overflow: visible;
    `;

    for (let i = 0; i < points.length - 1; i++) {
      const from = points[i];
      const to = points[i + 1];

      const line = document.createElementNS(svgNS, 'line');
      line.setAttribute('x1', String(from.x));
      line.setAttribute('y1', String(from.y));
      line.setAttribute('x2', String(to.x));
      line.setAttribute('y2', String(to.y));
      line.setAttribute('stroke', '#c93a30');
      line.setAttribute('stroke-width', '2');
      line.setAttribute('stroke-opacity', '0.35');
      line.setAttribute('stroke-dasharray', '6,4');
      svg.appendChild(line);
    }

    container.appendChild(svg);
  }

  // Draw numbered circles and outlines
  for (const pt of points) {
    const { rect, index } = pt;

    // Subtle outline around the element
    const outline = document.createElement('div');
    outline.className = FOCUS_CLASS;
    outline.style.cssText = `
      position: absolute;
      top: ${rect.top + window.scrollY - 2}px;
      left: ${rect.left + window.scrollX - 2}px;
      width: ${rect.width + 4}px;
      height: ${rect.height + 4}px;
      border: 2px solid #c93a3066;
      border-radius: 3px;
      pointer-events: none;
      z-index: 2147483645;
      box-sizing: border-box;
    `;

    // Numbered circle at top-left of element
    const indicator = document.createElement('div');
    indicator.className = FOCUS_CLASS;
    indicator.style.cssText = `
      position: absolute;
      top: ${rect.top + window.scrollY - 10}px;
      left: ${rect.left + window.scrollX - 10}px;
      width: 22px;
      height: 22px;
      background: #c93a30;
      color: white;
      font-size: 10px;
      font-weight: 700;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      pointer-events: none;
      z-index: 2147483646;
      box-shadow: 0 1px 3px rgba(0,0,0,0.3);
      line-height: 1;
    `;
    indicator.textContent = String(index);

    container.appendChild(outline);
    container.appendChild(indicator);
  }
}

export function hideFocusIndicators(): void {
  removeByClass(FOCUS_CLASS);
}
