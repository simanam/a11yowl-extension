import ProBadge from '../components/ProBadge.tsx';

export default function AIFixTab() {
  return (
    <div className="space-y-4">
      <ProBadge />

      <div className="text-center py-8">
        <div className="text-4xl mb-3">🤖</div>
        <h3 className="font-semibold text-gray-900">AI Fix Suggestions</h3>
        <p className="text-sm text-gray-500 mt-2 max-w-[240px] mx-auto">
          Get AI-powered code fixes for every accessibility issue. Includes
          before/after code snippets and DIY steps.
        </p>

        <div className="mt-4 space-y-2 text-sm text-gray-600">
          <div className="flex items-center justify-center gap-2">
            <span className="text-green-500">✓</span>
            100 AI fixes per day
          </div>
          <div className="flex items-center justify-center gap-2">
            <span className="text-green-500">✓</span>
            Brand-aware color suggestions
          </div>
          <div className="flex items-center justify-center gap-2">
            <span className="text-green-500">✓</span>
            AI alt-text generation (20/day)
          </div>
        </div>

        <button className="mt-6 py-2.5 px-6 bg-[#c93a30] text-white font-medium rounded-lg hover:bg-[#a83228] transition-colors">
          Upgrade to Pro — $12.99/mo
        </button>
        <p className="text-[10px] text-gray-400 mt-2">
          or $99/year (save 36%)
        </p>
      </div>
    </div>
  );
}
