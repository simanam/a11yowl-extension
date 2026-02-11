import { CVD_MATRICES } from '../lib/cvd-matrices.ts';

const SVG_CONTAINER_ID = 'a11yowl-cvd-svg';
const FILTER_ID = 'a11yowl-cvd-filter';
const STYLE_PREFIX = 'a11yowl-sim-';

// Track active simulations so multiple can run concurrently
const activeSimulations = new Map<string, number>(); // type → intensity (0-100)

export function applySimulation(type: string, intensity?: number): void {
  const level = intensity ?? 60;
  activeSimulations.set(type, level);
  rebuildEffects();
}

export function removeSimulation(type?: string): void {
  if (type) {
    activeSimulations.delete(type);
  } else {
    activeSimulations.clear();
  }
  rebuildEffects();
}

function rebuildEffects(): void {
  // Clear all existing simulation artifacts
  document.getElementById(SVG_CONTAINER_ID)?.remove();
  document.querySelectorAll(`[id^="${STYLE_PREFIX}"]`).forEach((el) => el.remove());
  document.documentElement.style.filter = '';

  // Clean up mouse-tracking vision overlays & listeners
  removeVisionOverlay(PERIPHERAL_OVERLAY_ID);
  removeVisionOverlay(CENTRAL_OVERLAY_ID);

  // Restore any scrambled text
  cleanupDyslexia();

  if (activeSimulations.size === 0) return;

  // Build combined CSS filter chain
  const filters: string[] = [];

  for (const [type, intensity] of activeSimulations) {
    const pct = intensity / 100;

    if (type in CVD_MATRICES) {
      injectCVDFilter(type);
      filters.push(`url(#${FILTER_ID})`);
    } else if (type === 'blur' || type === 'cataracts') {
      const maxBlur = type === 'cataracts' ? 4 : 5;
      filters.push(`blur(${(pct * maxBlur).toFixed(1)}px)`);
    } else if (type === 'glare') {
      filters.push(`brightness(${(1 + pct * 0.8).toFixed(2)})`);
      filters.push(`contrast(${(1 - pct * 0.3).toFixed(2)})`);
    } else if (type === 'yellowing') {
      filters.push(`sepia(${(pct * 0.7).toFixed(2)})`);
    } else if (type === 'contrast-loss') {
      filters.push(`contrast(${(1 - pct * 0.6).toFixed(2)})`);
    } else if (type === 'peripheral-vision') {
      injectPeripheralVision(pct);
    } else if (type === 'central-vision') {
      injectCentralVision(pct);
    } else if (type === 'double-vision') {
      injectDoubleVision(pct);
    } else if (type === 'dyslexia') {
      injectDyslexia(pct);
    } else if (type === 'reduced-motion') {
      injectReducedMotion(pct);
    }
  }

  if (filters.length > 0) {
    document.documentElement.style.filter = filters.join(' ');
  }
}

function injectCVDFilter(type: string): void {
  const matrix = CVD_MATRICES[type];
  if (!matrix) return;

  if (document.getElementById(SVG_CONTAINER_ID)) return;

  const values = matrix.join(' ');
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" style="position:absolute;width:0;height:0;overflow:hidden">
      <filter id="${FILTER_ID}">
        <feColorMatrix type="matrix" values="${values}"/>
      </filter>
    </svg>`;

  const container = document.createElement('div');
  container.id = SVG_CONTAINER_ID;
  container.innerHTML = svg;
  document.body.appendChild(container);
}

// --- Mouse-tracking vision overlays ---

const PERIPHERAL_OVERLAY_ID = `${STYLE_PREFIX}peripheral-overlay`;
const CENTRAL_OVERLAY_ID = `${STYLE_PREFIX}central-overlay`;

// Store handlers so we can remove them on cleanup
const visionMouseHandlers = new Map<string, (e: MouseEvent) => void>();

function createVisionOverlay(id: string): HTMLDivElement {
  let overlay = document.getElementById(id) as HTMLDivElement | null;
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.id = id;
    overlay.style.cssText = 'position:fixed;inset:0;z-index:2147483646;pointer-events:none;';
    document.body.appendChild(overlay);
  }
  return overlay;
}

function removeVisionOverlay(id: string): void {
  document.getElementById(id)?.remove();
  const handler = visionMouseHandlers.get(id);
  if (handler) {
    document.removeEventListener('mousemove', handler);
    visionMouseHandlers.delete(id);
  }
}

function injectPeripheralVision(pct: number): void {
  removeVisionOverlay(PERIPHERAL_OVERLAY_ID);

  const radius = 30 - pct * 20; // 30% → 10% of viewport
  const fade = radius + 15;
  const overlay = createVisionOverlay(PERIPHERAL_OVERLAY_ID);

  // Start at center
  overlay.style.background = `radial-gradient(circle at 50% 50%, transparent ${radius}%, rgba(0,0,0,0.95) ${fade}%)`;

  const handler = (e: MouseEvent) => {
    const x = (e.clientX / window.innerWidth) * 100;
    const y = (e.clientY / window.innerHeight) * 100;
    overlay.style.background = `radial-gradient(circle at ${x.toFixed(1)}% ${y.toFixed(1)}%, transparent ${radius}%, rgba(0,0,0,0.95) ${fade}%)`;
  };

  document.addEventListener('mousemove', handler);
  visionMouseHandlers.set(PERIPHERAL_OVERLAY_ID, handler);
}

function injectCentralVision(pct: number): void {
  removeVisionOverlay(CENTRAL_OVERLAY_ID);

  const radius = 5 + pct * 15; // 5% → 20% of viewport
  const fade = radius + 10;
  const overlay = createVisionOverlay(CENTRAL_OVERLAY_ID);

  // Start at center
  overlay.style.background = `radial-gradient(circle at 50% 50%, rgba(0,0,0,0.9) ${radius}%, transparent ${fade}%)`;

  const handler = (e: MouseEvent) => {
    const x = (e.clientX / window.innerWidth) * 100;
    const y = (e.clientY / window.innerHeight) * 100;
    overlay.style.background = `radial-gradient(circle at ${x.toFixed(1)}% ${y.toFixed(1)}%, rgba(0,0,0,0.9) ${radius}%, transparent ${fade}%)`;
  };

  document.addEventListener('mousemove', handler);
  visionMouseHandlers.set(CENTRAL_OVERLAY_ID, handler);
}

function injectDoubleVision(pct: number): void {
  const offset = 2 + pct * 6; // 2px → 8px
  const style = document.createElement('style');
  style.id = `${STYLE_PREFIX}double-vision`;
  style.textContent = `
    html {
      text-shadow: ${offset}px ${offset * 0.5}px 0 rgba(0,0,0,0.15) !important;
    }
    img, video, svg, canvas {
      box-shadow: ${offset}px ${offset * 0.5}px 0 rgba(0,0,0,0.1) !important;
    }
  `;
  document.head.appendChild(style);
}

// --- Dyslexia letter-scrambling simulation ---

// Store original text nodes so we can restore them
const dyslexiaOriginals = new Map<Text, string>();

// Confusable letter pairs — letters that dyslexic readers commonly swap
const CONFUSIONS: Record<string, string[]> = {
  b: ['d', 'p'], d: ['b', 'q'], p: ['b', 'q', 'd'], q: ['d', 'p'],
  m: ['w', 'n'], w: ['m'], n: ['m', 'u'], u: ['n'],
  i: ['l', 'j'], l: ['i', '1'], j: ['i'],
  a: ['e', 'o'], e: ['a', 'o'], o: ['a', 'e', '0'],
  s: ['z', '5'], z: ['s'],
  f: ['t'], t: ['f'],
  r: ['n'], h: ['n'],
  c: ['o', 'e'],
};

function scrambleWord(word: string, intensity: number): string {
  if (word.length <= 2) return word;

  const chars = word.split('');
  // Keep first and last character, scramble the middle
  // Intensity controls how many letters get affected
  const scrambleCount = Math.max(1, Math.round((chars.length - 2) * intensity * 0.6));

  // Pick random indices in the middle to scramble
  const middleIndices: number[] = [];
  for (let i = 1; i < chars.length - 1; i++) middleIndices.push(i);

  // Shuffle and pick scrambleCount indices
  for (let i = middleIndices.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [middleIndices[i], middleIndices[j]] = [middleIndices[j], middleIndices[i]];
  }
  const toScramble = middleIndices.slice(0, scrambleCount);

  for (const idx of toScramble) {
    const ch = chars[idx].toLowerCase();
    // Either swap with a confusable letter, or swap positions with a neighbor
    if (CONFUSIONS[ch] && Math.random() < 0.5) {
      // Replace with a confusable letter
      const replacement = CONFUSIONS[ch][Math.floor(Math.random() * CONFUSIONS[ch].length)];
      chars[idx] = chars[idx] === chars[idx].toUpperCase() ? replacement.toUpperCase() : replacement;
    } else if (idx + 1 < chars.length - 1) {
      // Swap with next character (adjacent transposition)
      [chars[idx], chars[idx + 1]] = [chars[idx + 1], chars[idx]];
    }
  }

  return chars.join('');
}

function scrambleTextContent(text: string, intensity: number): string {
  // Split into words, scramble each, rejoin
  return text.replace(/[a-zA-Z]{3,}/g, (word) => {
    // Only scramble ~60-90% of words based on intensity
    if (Math.random() > 0.4 + intensity * 0.5) return word;
    return scrambleWord(word, intensity);
  });
}

function getTextNodes(root: Node): Text[] {
  const nodes: Text[] = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      // Skip script, style, noscript, our own overlays
      const parent = node.parentElement;
      if (!parent) return NodeFilter.FILTER_REJECT;
      const tag = parent.tagName;
      if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'NOSCRIPT' || tag === 'TEXTAREA' || tag === 'INPUT')
        return NodeFilter.FILTER_REJECT;
      if (parent.closest(`#${STYLE_PREFIX}dyslexia, [id^="a11yowl"]`))
        return NodeFilter.FILTER_REJECT;
      // Only process nodes with actual text
      if (node.textContent && node.textContent.trim().length > 0)
        return NodeFilter.FILTER_ACCEPT;
      return NodeFilter.FILTER_SKIP;
    },
  });
  let n: Text | null;
  while ((n = walker.nextNode() as Text | null)) nodes.push(n);
  return nodes;
}

let dyslexiaInterval: ReturnType<typeof setInterval> | null = null;

function scrambleAllText(pct: number): void {
  // Re-scramble from originals each tick so text keeps shifting
  for (const [node, original] of dyslexiaOriginals) {
    if (node.parentNode) {
      node.textContent = scrambleTextContent(original, pct);
    }
  }
}

function injectDyslexia(pct: number): void {
  cleanupDyslexia();

  // Collect all text nodes and store originals
  const textNodes = getTextNodes(document.body);
  for (const node of textNodes) {
    const original = node.textContent || '';
    dyslexiaOriginals.set(node, original);
  }

  // Initial scramble
  scrambleAllText(pct);

  // Continuously re-scramble so letters keep shifting
  // Interval: faster at higher intensity (2.5s → 1s)
  const intervalMs = Math.round(2500 - pct * 1500);
  dyslexiaInterval = setInterval(() => scrambleAllText(pct), intervalMs);
}

function cleanupDyslexia(): void {
  if (dyslexiaInterval) {
    clearInterval(dyslexiaInterval);
    dyslexiaInterval = null;
  }
  for (const [node, original] of dyslexiaOriginals) {
    if (node.parentNode) {
      node.textContent = original;
    }
  }
  dyslexiaOriginals.clear();
}

function injectReducedMotion(_pct: number): void {
  // Force disable all animations and transitions — emulates what a user with
  // prefers-reduced-motion: reduce enabled would experience if the site
  // doesn't properly handle the media query
  const style = document.createElement('style');
  style.id = `${STYLE_PREFIX}reduced-motion`;
  style.textContent = `
    *, *::before, *::after {
      animation-duration: 0.001ms !important;
      animation-delay: 0s !important;
      animation-iteration-count: 1 !important;
      transition-duration: 0.001ms !important;
      transition-delay: 0s !important;
      scroll-behavior: auto !important;
    }
  `;
  document.head.appendChild(style);

  // Pause all videos
  document.querySelectorAll('video[autoplay]').forEach((v) => {
    (v as HTMLVideoElement).pause();
  });
}
