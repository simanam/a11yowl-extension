import { useAxeResults } from '../hooks/useAxeResults.ts';
import IssueCard from '../components/IssueCard.tsx';

export default function CheckerTab() {
  const { scanResults, isScanning, runScan, exportCSV, exportJSON } = useAxeResults();

  return (
    <div className="space-y-4">
      {/* Scan Button */}
      <button
        onClick={runScan}
        disabled={isScanning}
        className="w-full py-2.5 px-4 bg-[#c93a30] text-white font-medium rounded-lg hover:bg-[#a83228] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
      >
        {isScanning ? 'Scanning...' : 'Run Accessibility Scan'}
      </button>

      {/* Results */}
      {scanResults && (
        <>
          {/* Summary */}
          <div className="grid grid-cols-4 gap-2 text-center">
            {(['critical', 'high', 'medium', 'low'] as const).map((severity) => {
              const count = scanResults.issues.filter((i) => i.severity === severity).length;
              const colors = {
                critical: 'bg-red-50 text-red-700 border-red-200',
                high: 'bg-orange-50 text-orange-700 border-orange-200',
                medium: 'bg-amber-50 text-amber-700 border-amber-200',
                low: 'bg-blue-50 text-blue-700 border-blue-200',
              };
              return (
                <div
                  key={severity}
                  className={`rounded-lg border p-2 ${colors[severity]}`}
                >
                  <div className="text-lg font-bold">{count}</div>
                  <div className="text-[10px] uppercase font-medium">{severity}</div>
                </div>
              );
            })}
          </div>

          {/* Passes */}
          <p className="text-sm text-green-600">
            {scanResults.passes} checks passed
          </p>

          {/* Export */}
          <div className="flex gap-2">
            <button
              onClick={exportCSV}
              className="flex-1 py-1.5 px-3 text-xs border border-gray-300 rounded hover:bg-gray-50"
            >
              Copy CSV
            </button>
            <button
              onClick={exportJSON}
              className="flex-1 py-1.5 px-3 text-xs border border-gray-300 rounded hover:bg-gray-50"
            >
              Copy JSON
            </button>
          </div>

          {/* Issue List */}
          <div className="space-y-2">
            {scanResults.issues.map((issue) => (
              <IssueCard key={issue.id} issue={issue} />
            ))}
          </div>

          {scanResults.issues.length === 0 && (
            <div className="text-center py-8 text-green-600">
              <div className="text-3xl mb-2">🎉</div>
              <p className="font-medium">No issues found!</p>
              <p className="text-sm text-gray-500 mt-1">
                This page passes all WCAG checks.
              </p>
            </div>
          )}
        </>
      )}

      {!scanResults && !isScanning && (
        <div className="text-center py-8 text-gray-400">
          <div className="text-3xl mb-2">🦉</div>
          <p className="text-sm">
            Click "Run Accessibility Scan" to check this page.
          </p>
        </div>
      )}
    </div>
  );
}
