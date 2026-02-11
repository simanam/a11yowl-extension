import { useState, useEffect } from 'react';

interface LinkInfo {
  text: string;
  href: string;
  selector: string;
  hasText: boolean;
  isExternal: boolean;
}

export default function LinksPage() {
  const [links, setLinks] = useState<LinkInfo[]>([]);
  const [loading, setLoading] = useState(true);

  function scanLinks() {
    setLoading(true);
    chrome.runtime.sendMessage({ type: 'SCAN_LINKS' }).then((response) => {
      if (response?.items) setLinks(response.items as LinkInfo[]);
      setLoading(false);
    }).catch(() => setLoading(false));
  }

  useEffect(() => { scanLinks(); }, []);

  const empty = links.filter((l) => !l.hasText);

  return (
    <div className="space-y-5">
      {loading && (
        <div className="flex items-center justify-center gap-2 py-8 text-gray-400">
          <div className="w-4 h-4 border-2 border-gray-300 border-t-[#c93a30] rounded-full animate-spin" />
          <span className="text-sm">Scanning links...</span>
        </div>
      )}

      {!loading && links.length > 0 && (
        <>
          <div className="flex items-center gap-3 px-1">
            <div className="text-sm text-gray-600">
              {links.length} link{links.length !== 1 ? 's' : ''} found
            </div>
            <div className={`text-sm font-medium ${empty.length > 0 ? 'text-red-600' : 'text-green-600'}`}>
              {empty.length > 0 ? `${empty.length} empty` : 'All have text'}
            </div>
          </div>

          {empty.length > 0 && (
            <div className="space-y-1">
              <h3 className="text-xs font-semibold text-red-700 uppercase tracking-wide">Empty links</h3>
              {empty.map((link, i) => (
                <LinkCard key={`empty-${i}`} link={link} />
              ))}
            </div>
          )}

          {links.filter((l) => l.hasText).length > 0 && (
            <div className="space-y-1">
              <h3 className="text-xs font-semibold text-green-700 uppercase tracking-wide">
                Valid links ({links.filter((l) => l.hasText).length})
              </h3>
              {links.filter((l) => l.hasText).slice(0, 50).map((link, i) => (
                <LinkCard key={`valid-${i}`} link={link} />
              ))}
            </div>
          )}
        </>
      )}

      {!loading && links.length === 0 && (
        <div className="text-center py-8 text-gray-400">
          <p className="text-sm">No links found on this page.</p>
        </div>
      )}

      {!loading && (
        <button
          onClick={scanLinks}
          className="w-full py-2 px-4 text-sm text-gray-600 border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors"
        >
          Re-scan
        </button>
      )}
    </div>
  );
}

function LinkCard({ link }: { link: LinkInfo }) {
  return (
    <div className="flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-gray-50 transition-colors">
      <div className={`w-2 h-2 rounded-full shrink-0 ${link.hasText ? 'bg-green-400' : 'bg-red-400'}`} />
      <div className="flex-1 min-w-0">
        <p className="text-sm text-gray-800 truncate">{link.text || '(empty link)'}</p>
        <p className="text-[10px] text-gray-400 font-mono truncate">{link.href}</p>
      </div>
      {link.isExternal && (
        <span className="text-[10px] text-gray-400 bg-gray-100 rounded px-1.5 py-0.5">ext</span>
      )}
    </div>
  );
}
