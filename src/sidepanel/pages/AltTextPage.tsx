import { useState, useEffect, useMemo } from 'react';

interface ImageInfo {
  src: string;
  alt: string;
  selector: string;
  hasAlt: boolean;
  category: 'missing' | 'decorative' | 'alt-text';
  width: number;
  height: number;
  role: string;
  ariaHidden: boolean;
}

type FilterType = 'all' | 'missing' | 'decorative' | 'alt-text';

const FILTER_OPTIONS: { value: FilterType; label: string }[] = [
  { value: 'all', label: 'All types' },
  { value: 'missing', label: 'Missing' },
  { value: 'decorative', label: 'Decorative' },
  { value: 'alt-text', label: 'Alt text' },
];

export default function AltTextPage() {
  const [images, setImages] = useState<ImageInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [labelsOn, setLabelsOn] = useState(false);
  const [filter, setFilter] = useState<FilterType>('all');
  const [selectedImage, setSelectedImage] = useState<ImageInfo | null>(null);

  function scanImages() {
    setLoading(true);
    chrome.runtime.sendMessage({ type: 'SCAN_IMAGES' }).then((response) => {
      if (response?.items) setImages(response.items as ImageInfo[]);
      setLoading(false);
    }).catch(() => setLoading(false));
  }

  useEffect(() => { scanImages(); }, []);

  // Clean up overlays on unmount
  useEffect(() => {
    return () => {
      chrome.runtime.sendMessage({ type: 'HIDE_IMAGE_LABELS' }).catch(() => {});
    };
  }, []);

  function toggleLabels() {
    const newState = !labelsOn;
    setLabelsOn(newState);
    chrome.runtime.sendMessage({
      type: newState ? 'SHOW_IMAGE_LABELS' : 'HIDE_IMAGE_LABELS',
    }).catch(() => {});
  }

  const filtered = useMemo(() => {
    if (filter === 'all') return images;
    return images.filter((img) => img.category === filter);
  }, [images, filter]);

  const counts = useMemo(() => ({
    total: images.length,
    missing: images.filter((i) => i.category === 'missing').length,
    decorative: images.filter((i) => i.category === 'decorative').length,
    altText: images.filter((i) => i.category === 'alt-text').length,
  }), [images]);

  function highlightImage(selector: string) {
    chrome.runtime.sendMessage({ type: 'HIGHLIGHT_ISSUE', selector, severity: 'medium' }).catch(() => {});
  }

  return (
    <div className="space-y-1">
      {/* Image preview modal */}
      {selectedImage && (
        <ImagePreviewModal
          image={selectedImage}
          onClose={() => setSelectedImage(null)}
        />
      )}

      {/* Header with Labels toggle */}
      <div className="flex items-center justify-between px-1 pb-2">
        <p className="text-sm text-gray-500 flex-1 pr-3">
          Make your website accessible to people using screen-readers by providing
          appropriate alt-text for images.
        </p>
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-xs text-gray-500 font-medium">Labels</span>
          <button
            onClick={toggleLabels}
            className={`relative w-[56px] h-7 rounded-full transition-colors ${
              labelsOn ? 'bg-green-500' : 'bg-gray-300'
            }`}
          >
            <span className={`absolute top-0.5 w-6 h-6 rounded-full bg-white shadow transition-transform ${
              labelsOn ? 'translate-x-[28px]' : 'translate-x-0.5'
            }`} />
            <span className={`absolute inset-0 flex items-center text-[10px] font-bold text-white ${
              labelsOn ? 'justify-start pl-1.5' : 'justify-end pr-1.5'
            }`}>
              {labelsOn ? 'ON' : 'OFF'}
            </span>
          </button>
        </div>
      </div>

      {/* Filter dropdown */}
      {!loading && images.length > 0 && (
        <div className="px-1 pb-2">
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value as FilterType)}
            className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg bg-white text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#5b4fcf]/30 focus:border-[#5b4fcf]"
          >
            {FILTER_OPTIONS.map((opt) => {
              const count =
                opt.value === 'all' ? counts.total :
                opt.value === 'missing' ? counts.missing :
                opt.value === 'decorative' ? counts.decorative :
                counts.altText;
              return (
                <option key={opt.value} value={opt.value}>
                  {opt.label} ({count})
                </option>
              );
            })}
          </select>
        </div>
      )}

      {/* Summary badges */}
      {!loading && images.length > 0 && (
        <div className="flex gap-2 px-1 pb-2 flex-wrap">
          {counts.missing > 0 && (
            <span className="text-[10px] font-semibold bg-red-50 text-red-700 border border-red-200 rounded-full px-2.5 py-0.5">
              {counts.missing} missing
            </span>
          )}
          {counts.decorative > 0 && (
            <span className="text-[10px] font-semibold bg-amber-50 text-amber-700 border border-amber-200 rounded-full px-2.5 py-0.5">
              {counts.decorative} decorative
            </span>
          )}
          {counts.altText > 0 && (
            <span className="text-[10px] font-semibold bg-green-50 text-green-700 border border-green-200 rounded-full px-2.5 py-0.5">
              {counts.altText} with alt text
            </span>
          )}
        </div>
      )}

      {/* Loading */}
      {loading && (
        <div className="flex items-center justify-center gap-2 py-8 text-gray-400">
          <div className="w-4 h-4 border-2 border-gray-300 border-t-[#c93a30] rounded-full animate-spin" />
          <span className="text-sm">Scanning images...</span>
        </div>
      )}

      {/* Image list */}
      {!loading && filtered.length > 0 && (
        <div className="space-y-0.5">
          {filtered.map((img, i) => (
            <ImageCard
              key={i}
              image={img}
              onPreview={() => setSelectedImage(img)}
              onHighlight={() => highlightImage(img.selector)}
            />
          ))}
        </div>
      )}

      {/* Empty state */}
      {!loading && images.length === 0 && (
        <div className="text-center py-8">
          <p className="text-sm text-gray-400">No images found on this page.</p>
        </div>
      )}

      {/* Filtered empty */}
      {!loading && images.length > 0 && filtered.length === 0 && (
        <div className="text-center py-6">
          <p className="text-sm text-gray-400">
            No {filter === 'missing' ? 'missing' : filter === 'decorative' ? 'decorative' : 'images with alt text'} found.
          </p>
        </div>
      )}

      {/* Re-scan */}
      {!loading && (
        <div className="pt-2 px-1">
          <button
            onClick={scanImages}
            className="w-full py-2 px-4 text-sm text-gray-600 border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors"
          >
            Re-scan
          </button>
        </div>
      )}

      {/* Tips */}
      <div className="py-3.5 px-1">
        <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
          Alt text tips
        </h3>
        <ul className="space-y-1.5 text-sm text-gray-600">
          <li className="flex items-start gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-green-400 mt-1.5 shrink-0" />
            Describe the image's purpose, not just its appearance
          </li>
          <li className="flex items-start gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-green-400 mt-1.5 shrink-0" />
            Use empty alt="" for purely decorative images
          </li>
          <li className="flex items-start gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-green-400 mt-1.5 shrink-0" />
            Keep alt text concise — under 125 characters
          </li>
          <li className="flex items-start gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-green-400 mt-1.5 shrink-0" />
            Don't start with "image of" or "picture of"
          </li>
        </ul>
      </div>
    </div>
  );
}

// --- Image Card ---

function ImageCard({
  image,
  onPreview,
  onHighlight,
}: {
  image: ImageInfo;
  onPreview: () => void;
  onHighlight: () => void;
}) {
  const categoryColor =
    image.category === 'missing' ? { bg: '#fef2f2', border: '#dc2626', text: '#dc2626', label: 'Missing alt' } :
    image.category === 'decorative' ? { bg: '#fffbeb', border: '#d97706', text: '#d97706', label: 'Decorative' } :
    { bg: '#f0fdf4', border: '#16a34a', text: '#16a34a', label: 'Has alt text' };

  return (
    <div className="border-b border-gray-100 last:border-b-0">
      <div className="flex items-start gap-3 py-3 px-1">
        {/* Thumbnail — click to preview */}
        <button
          onClick={onPreview}
          className="w-14 h-14 rounded-lg bg-gray-100 shrink-0 overflow-hidden border border-gray-200 hover:border-[#5b4fcf] transition-colors cursor-zoom-in"
        >
          <img
            src={image.src}
            alt=""
            className="w-full h-full object-cover"
            onError={(e) => {
              const target = e.target as HTMLImageElement;
              target.style.display = 'none';
              target.parentElement!.innerHTML = '<span style="display:flex;align-items:center;justify-content:center;width:100%;height:100%;color:#9ca3af;font-size:10px;">No preview</span>';
            }}
          />
        </button>

        {/* Details */}
        <div className="flex-1 min-w-0">
          {/* Category badge */}
          <span
            className="text-[10px] font-semibold rounded px-1.5 py-0.5 inline-block mb-1"
            style={{
              backgroundColor: categoryColor.bg,
              color: categoryColor.text,
              border: `1px solid ${categoryColor.border}30`,
            }}
          >
            {categoryColor.label}
          </span>

          {/* Alt text or status */}
          {image.category === 'alt-text' && (
            <p className="text-sm text-gray-700 line-clamp-2">"{image.alt}"</p>
          )}
          {image.category === 'decorative' && (
            <p className="text-xs text-gray-500">
              This image has an empty alt attribute (alt=""). It has been marked as decorative.
            </p>
          )}
          {image.category === 'missing' && (
            <p className="text-xs text-red-600">
              This image has no alt attribute. Screen readers cannot describe it.
            </p>
          )}

          {/* Dimensions + actions */}
          <div className="flex items-center gap-2 mt-1.5">
            {image.width > 0 && (
              <span className="text-[10px] text-gray-400">
                {image.width} x {image.height}
              </span>
            )}
            <button
              onClick={onHighlight}
              className="text-[10px] text-[#5b4fcf] hover:underline"
            >
              Find on page
            </button>
          </div>
        </div>
      </div>

      {/* Generate alt text CTA for missing images */}
      {image.category === 'missing' && (
        <div className="px-1 pb-3">
          <GenerateAltButton image={image} />
        </div>
      )}
    </div>
  );
}

// --- Generate Alt Text Button (Pro feature) ---

function GenerateAltButton({ image }: { image: ImageInfo }) {
  const [generating, setGenerating] = useState(false);
  const [suggestion, setSuggestion] = useState<string | null>(null);
  const [isPro, setIsPro] = useState<boolean | null>(null);

  useEffect(() => {
    chrome.runtime.sendMessage({ type: 'GET_SUBSCRIPTION' }).then((resp) => {
      if (resp?.tier) setIsPro(resp.tier === 'pro');
      else setIsPro(false);
    }).catch(() => setIsPro(false));
  }, []);

  function handleGenerate() {
    if (isPro === false) return; // Show upgrade prompt instead
    setGenerating(true);
    // TODO: Wire to actual AI backend endpoint
    // For now, simulate with a timeout
    chrome.runtime.sendMessage({
      type: 'GET_AI_FIX',
      issue: {
        id: 'img-alt-' + Date.now(),
        ruleId: 'image-alt',
        severity: 'critical' as const,
        description: 'Image missing alt text',
        help: 'Images must have alternate text',
        helpUrl: 'https://dequeuniversity.com/rules/axe/4.4/image-alt',
        wcagCriterion: '1.1.1',
        selector: image.selector,
        html: `<img src="${image.src}">`,
        failureSummary: 'Fix the following: Element does not have an alt attribute',
        confidence: 1,
      },
    }).then((resp) => {
      if (resp?.suggestion) {
        setSuggestion(resp.suggestion);
      } else {
        setSuggestion('A descriptive alt text for this image.');
      }
      setGenerating(false);
    }).catch(() => {
      setGenerating(false);
    });
  }

  if (suggestion) {
    return (
      <div className="bg-green-50 border border-green-200 rounded-lg px-3 py-2">
        <p className="text-[10px] text-green-700 font-semibold uppercase mb-1">Suggested alt text</p>
        <p className="text-sm text-green-800">"{suggestion}"</p>
        <button
          onClick={() => {
            navigator.clipboard.writeText(suggestion);
          }}
          className="text-[10px] text-[#5b4fcf] hover:underline mt-1"
        >
          Copy to clipboard
        </button>
      </div>
    );
  }

  if (isPro === false) {
    return (
      <button
        className="w-full flex items-center justify-center gap-2 py-2 px-3 bg-gray-50 border border-gray-200 rounded-lg hover:bg-gray-100 transition-colors"
      >
        <svg className="w-3.5 h-3.5 text-gray-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
          <path d="M7 11V7a5 5 0 0 1 10 0v4" />
        </svg>
        <span className="text-xs text-gray-600">
          Upgrade to <strong className="text-[#c93a30]">Pro</strong> for AI alt text suggestions
        </span>
      </button>
    );
  }

  return (
    <button
      onClick={handleGenerate}
      disabled={generating}
      className="w-full flex items-center justify-center gap-2 py-2 px-3 bg-[#5b4fcf]/10 border border-[#5b4fcf]/20 rounded-lg hover:bg-[#5b4fcf]/15 transition-colors disabled:opacity-50"
    >
      {generating ? (
        <>
          <div className="w-3.5 h-3.5 border-2 border-[#5b4fcf]/30 border-t-[#5b4fcf] rounded-full animate-spin" />
          <span className="text-xs text-[#5b4fcf]">Generating...</span>
        </>
      ) : (
        <>
          <svg className="w-3.5 h-3.5 text-[#5b4fcf]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z" />
          </svg>
          <span className="text-xs text-[#5b4fcf] font-medium">Generate alt text</span>
        </>
      )}
    </button>
  );
}

// --- Image Preview Modal ---

function ImagePreviewModal({
  image,
  onClose,
}: {
  image: ImageInfo;
  onClose: () => void;
}) {
  const categoryColor =
    image.category === 'missing' ? { bg: '#fef2f2', text: '#dc2626', label: 'Missing alt' } :
    image.category === 'decorative' ? { bg: '#fffbeb', text: '#d97706', label: 'Decorative' } :
    { bg: '#f0fdf4', text: '#16a34a', label: 'Has alt text' };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-xl max-w-sm w-full max-h-[80vh] overflow-auto shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Image */}
        <div className="bg-gray-100 rounded-t-xl overflow-hidden">
          <img
            src={image.src}
            alt={image.alt || ''}
            className="w-full h-auto max-h-[50vh] object-contain"
            onError={(e) => {
              (e.target as HTMLImageElement).style.display = 'none';
            }}
          />
        </div>

        {/* Info */}
        <div className="p-4 space-y-3">
          {/* Category badge */}
          <span
            className="text-[10px] font-semibold rounded px-2 py-0.5 inline-block"
            style={{ backgroundColor: categoryColor.bg, color: categoryColor.text }}
          >
            {categoryColor.label}
          </span>

          {/* Alt text */}
          {image.category === 'alt-text' && (
            <div>
              <p className="text-[10px] text-gray-500 uppercase font-semibold mb-0.5">Alt text</p>
              <p className="text-sm text-gray-800">"{image.alt}"</p>
            </div>
          )}
          {image.category === 'decorative' && (
            <div className="space-y-1">
              <p className="text-sm text-gray-600">
                This image has an empty alt attribute (alt=""). This means it has been marked as decorative.
              </p>
              <ul className="text-xs text-gray-500 space-y-1 list-disc list-inside">
                <li>Check that this image should be marked as decorative.{' '}
                  <a href="https://www.w3.org/WAI/tutorials/images/decorative/" target="_blank" rel="noopener noreferrer" className="text-[#5b4fcf] underline">
                    About decorative images
                  </a>
                </li>
                <li>If this image requires alt text, you need to specify it.{' '}
                  <a href="https://www.w3.org/WAI/tutorials/images/tips/" target="_blank" rel="noopener noreferrer" className="text-[#5b4fcf] underline">
                    How to write alt text
                  </a>
                </li>
              </ul>
            </div>
          )}
          {image.category === 'missing' && (
            <div className="space-y-1">
              <p className="text-sm text-red-600 font-medium">
                This image has no alt attribute.
              </p>
              <p className="text-xs text-gray-500">
                Screen readers will either skip this image or announce the file name, which is confusing for users.
              </p>
            </div>
          )}

          {/* Dimensions */}
          {image.width > 0 && (
            <p className="text-[10px] text-gray-400">
              {image.width} x {image.height}px
              {image.role && ` · role="${image.role}"`}
              {image.ariaHidden && ' · aria-hidden'}
            </p>
          )}

          {/* Close button */}
          <button
            onClick={onClose}
            className="w-full py-2 text-sm text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
