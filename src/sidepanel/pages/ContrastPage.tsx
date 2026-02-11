import { useState, useEffect } from 'react';
import { checkContrast, type ContrastResult } from '../../lib/contrast.ts';
import { isValidHex, normalizeHex } from '../../lib/color-utils.ts';
import { IconEyeDropper, IconCheck, IconX } from '../components/Icons.tsx';

export default function ContrastPage() {
  const [foreground, setForeground] = useState('#000000');
  const [background, setBackground] = useState('#FFFFFF');
  const [result, setResult] = useState<ContrastResult | null>(null);

  function calculate(fg: string, bg: string) {
    if (isValidHex(fg) && isValidHex(bg)) {
      setResult(checkContrast(normalizeHex(fg), normalizeHex(bg)));
    } else {
      setResult(null);
    }
  }

  // Calculate on mount with defaults
  useEffect(() => { calculate(foreground, background); }, []);

  function handleFg(hex: string) { setForeground(hex); calculate(hex, background); }
  function handleBg(hex: string) { setBackground(hex); calculate(foreground, hex); }

  function handlePick(target: 'fg' | 'bg') {
    chrome.runtime.sendMessage({ type: 'PICK_COLOR' }).catch(() => {});
    const listener = (message: { type: string; hex?: string }) => {
      if (message.type === 'COLOR_PICKED' && message.hex) {
        target === 'fg' ? handleFg(message.hex) : handleBg(message.hex);
        chrome.runtime.onMessage.removeListener(listener);
      }
    };
    chrome.runtime.onMessage.addListener(listener);
  }

  const fgValid = isValidHex(foreground);
  const bgValid = isValidHex(background);
  const isPass = result ? result.aa_normal : false;

  return (
    <div className="space-y-6">
      {/* Description */}
      <p className="text-sm text-gray-500">
        According to{' '}
        <a href="https://www.w3.org/WAI/WCAG21/Understanding/contrast-minimum.html" target="_blank" rel="noopener noreferrer" className="text-[#5b4fcf] underline">
          WCAG
        </a>
        , contrast ratios should be at least 4.5:1 for normal text and 3:1 for large text. Check your color contrast below.
      </p>

      {/* Color inputs side by side */}
      <div className="grid grid-cols-2 gap-4">
        {/* Foreground */}
        <div>
          <label className="text-sm font-medium text-gray-700 mb-2 block">Foreground</label>
          <button
            onClick={() => handlePick('fg')}
            className="w-full h-16 rounded-xl border-2 border-gray-200 flex items-center justify-center hover:border-gray-300 transition-colors cursor-pointer"
            style={{ backgroundColor: fgValid ? foreground : '#000' }}
          >
            <IconEyeDropper className={`w-5 h-5 ${fgValid && foreground.toLowerCase() !== '#000000' && foreground.toLowerCase() !== '#000' ? 'text-white' : 'text-gray-400'}`} />
          </button>
          <input
            type="text"
            value={foreground}
            onChange={(e) => handleFg(e.target.value)}
            className={`mt-2 w-full px-3 py-2.5 text-sm border rounded-xl font-mono text-center ${
              fgValid ? 'border-gray-200 bg-gray-50' : 'border-red-300 bg-red-50'
            }`}
            placeholder="#000000"
          />
        </div>

        {/* Background */}
        <div>
          <label className="text-sm font-medium text-gray-700 mb-2 block">Background</label>
          <button
            onClick={() => handlePick('bg')}
            className="w-full h-16 rounded-xl border-2 border-gray-200 flex items-center justify-center hover:border-gray-300 transition-colors cursor-pointer"
            style={{ backgroundColor: bgValid ? background : '#fff' }}
          >
            <IconEyeDropper className="w-5 h-5 text-gray-400" />
          </button>
          <input
            type="text"
            value={background}
            onChange={(e) => handleBg(e.target.value)}
            className={`mt-2 w-full px-3 py-2.5 text-sm border rounded-xl font-mono text-center ${
              bgValid ? 'border-gray-200 bg-gray-50' : 'border-red-300 bg-red-50'
            }`}
            placeholder="#FFFFFF"
          />
        </div>
      </div>

      {/* Contrast ratio result */}
      {result && (
        <>
          <div className={`rounded-2xl p-5 flex items-center justify-between ${
            isPass ? 'bg-green-100' : 'bg-red-100'
          }`}>
            <div className={`text-3xl font-bold ${isPass ? 'text-gray-900' : 'text-gray-900'}`}>
              {result.ratio.toFixed(2)} : 1
            </div>
            <div className={`flex items-center gap-2 text-xl font-semibold ${
              isPass ? 'text-green-800' : 'text-red-800'
            }`}>
              {isPass ? 'Pass' : 'Fail'}
              {isPass ? (
                <IconCheck className="w-6 h-6 text-green-700" />
              ) : (
                <IconX className="w-6 h-6 text-red-700" />
              )}
            </div>
          </div>

          {/* AA / AAA grid */}
          <div className="space-y-3">
            <ResultRow label="Normal Text" checks={[
              { level: 'AA', pass: result.aa_normal },
              { level: 'AAA', pass: result.aaa_normal },
            ]} />
            <ResultRow label="Large Text" checks={[
              { level: 'AA', pass: result.aa_large },
              { level: 'AAA', pass: result.aaa_large },
            ]} />
            <ResultRow label="Graphics" checks={[
              { level: 'AA', pass: result.aa_large },
            ]} />
          </div>
        </>
      )}
    </div>
  );
}

function ResultRow({ label, checks }: { label: string; checks: Array<{ level: string; pass: boolean }> }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-sm font-medium text-gray-700">{label}</span>
      <div className="flex gap-2">
        {checks.map((check) => (
          <span
            key={check.level}
            className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-sm font-medium ${
              check.pass
                ? 'bg-green-100 text-green-800'
                : 'bg-red-100 text-red-800'
            }`}
          >
            {check.level}
            {check.pass ? (
              <IconCheck className="w-3.5 h-3.5" />
            ) : (
              <IconX className="w-3.5 h-3.5" />
            )}
          </span>
        ))}
      </div>
    </div>
  );
}
