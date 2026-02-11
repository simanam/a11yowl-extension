import { IconLock } from '../components/Icons.tsx';

export default function AIFixPage() {
  return (
    <div className="space-y-5">
      <div className="flex items-center justify-center gap-2 py-2 px-4 bg-amber-50 border border-amber-200 rounded-xl">
        <IconLock className="w-4 h-4 text-amber-600" />
        <span className="text-sm font-medium text-amber-700">Pro feature</span>
      </div>

      <div className="text-center py-6">
        <h3 className="text-lg font-semibold text-gray-900">AI fix suggestions</h3>
        <p className="text-sm text-gray-500 mt-2 max-w-[260px] mx-auto">
          Get AI-powered code fixes for every accessibility issue. Includes before/after
          code snippets and step-by-step DIY instructions.
        </p>

        <div className="mt-5 space-y-2.5 text-sm text-gray-600 text-left max-w-[240px] mx-auto">
          <Feature text="100 AI fix suggestions per day" />
          <Feature text="Before/after code snippets" />
          <Feature text="Brand-aware color suggestions" />
          <Feature text="Effort level estimates" />
        </div>

        <button className="mt-6 py-3 px-8 bg-[#c93a30] text-white font-medium rounded-xl hover:bg-[#a83228] transition-colors">
          Upgrade to Pro — $12.99/mo
        </button>
        <p className="text-[11px] text-gray-400 mt-2">or $99/year (save 36%)</p>
      </div>
    </div>
  );
}

function Feature({ text }: { text: string }) {
  return (
    <div className="flex items-center gap-2.5">
      <div className="w-4 h-4 rounded-full bg-green-100 flex items-center justify-center shrink-0">
        <svg className="w-2.5 h-2.5 text-green-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="20 6 9 17 4 12" />
        </svg>
      </div>
      <span>{text}</span>
    </div>
  );
}
