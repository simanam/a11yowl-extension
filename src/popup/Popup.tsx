import { useEffect, useState } from 'react';

interface LastScan {
  violations: unknown[];
  passes: number;
  timestamp: number;
}

export default function Popup() {
  const [lastScan, setLastScan] = useState<LastScan | null>(null);

  useEffect(() => {
    chrome.storage.session.get('lastScan', (data) => {
      if (data.lastScan) setLastScan(data.lastScan as LastScan);
    });
  }, []);

  function openSidePanel() {
    chrome.runtime.sendMessage({ type: 'REQUEST_SCAN' });
    // Side panel opens via the action click handler in service worker
    window.close();
  }

  const issueCount = lastScan?.violations?.length ?? 0;

  return (
    <div className="w-[280px] p-4 bg-white">
      {/* Header */}
      <div className="flex items-center gap-2 mb-3">
        <div className="w-8 h-8 bg-[#c93a30] rounded-lg flex items-center justify-center text-white text-sm font-bold">
          A
        </div>
        <div>
          <h1 className="text-sm font-bold text-gray-900">A11yOwl</h1>
          <p className="text-[10px] text-gray-500">Accessibility Checker</p>
        </div>
      </div>

      {/* Last Scan Summary */}
      {lastScan ? (
        <div className="mb-3 p-2.5 bg-gray-50 rounded-lg">
          <div className="flex items-center justify-between">
            <span className="text-xs text-gray-600">
              {issueCount} issue{issueCount !== 1 ? 's' : ''} found
            </span>
            <span className="text-xs text-green-600">
              {lastScan.passes} passed
            </span>
          </div>
        </div>
      ) : (
        <p className="text-xs text-gray-400 mb-3">No scan results yet</p>
      )}

      {/* Open Panel Button */}
      <button
        onClick={openSidePanel}
        className="w-full py-2 px-4 bg-[#c93a30] text-white text-sm font-medium rounded-lg hover:bg-[#a83228] transition-colors"
      >
        Open Full Panel
      </button>
    </div>
  );
}
