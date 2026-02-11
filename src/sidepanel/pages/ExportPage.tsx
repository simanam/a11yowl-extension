import { useAxeResults } from '../hooks/useAxeResults.ts';

export default function ExportPage() {
  const { scanResults, exportCSV, exportJSON } = useAxeResults();

  if (!scanResults) {
    return (
      <div className="space-y-5">
        <p className="text-sm text-gray-500">
          Export your scan results as CSV or JSON. Run an accessibility scan first.
        </p>
        <div className="text-center py-10 text-gray-400">
          <p className="text-sm">No scan results available.</p>
          <p className="text-xs mt-1">Go to Accessibility checker and run a scan first.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <p className="text-sm text-gray-500">
        Export {scanResults.issues.length} issue{scanResults.issues.length !== 1 ? 's' : ''} from
        your last scan.
      </p>

      <div className="space-y-3">
        <button
          onClick={exportCSV}
          className="w-full flex items-center justify-between py-3 px-4 border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors"
        >
          <div className="text-left">
            <p className="text-sm font-medium text-gray-800">Copy as CSV</p>
            <p className="text-[11px] text-gray-400">Rule, description, selector, severity, WCAG criterion</p>
          </div>
          <span className="text-xs text-gray-400">clipboard</span>
        </button>

        <button
          onClick={exportJSON}
          className="w-full flex items-center justify-between py-3 px-4 border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors"
        >
          <div className="text-left">
            <p className="text-sm font-medium text-gray-800">Copy as JSON</p>
            <p className="text-[11px] text-gray-400">Full issue data with all fields</p>
          </div>
          <span className="text-xs text-gray-400">clipboard</span>
        </button>
      </div>

      <div className="bg-gray-50 rounded-xl p-4">
        <h3 className="text-sm font-semibold text-gray-700 mb-1">Scan summary</h3>
        <div className="grid grid-cols-2 gap-2 text-sm text-gray-600">
          <div>Issues: <span className="font-medium text-gray-900">{scanResults.issues.length}</span></div>
          <div>Passed: <span className="font-medium text-gray-900">{scanResults.passes}</span></div>
          <div>Score: <span className="font-medium text-gray-900">{scanResults.score}/100</span></div>
          <div>Time: <span className="font-medium text-gray-900">{new Date(scanResults.scannedAt).toLocaleTimeString()}</span></div>
        </div>
      </div>
    </div>
  );
}
