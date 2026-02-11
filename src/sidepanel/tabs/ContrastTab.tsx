import { useState } from 'react';
import { checkContrast, type ContrastResult } from '../../lib/contrast.ts';
import { isValidHex, normalizeHex } from '../../lib/color-utils.ts';
import ColorPicker from '../components/ColorPicker.tsx';

export default function ContrastTab() {
  const [foreground, setForeground] = useState('#000000');
  const [background, setBackground] = useState('#ffffff');
  const [result, setResult] = useState<ContrastResult | null>(null);

  function calculate(fg: string, bg: string) {
    if (isValidHex(fg) && isValidHex(bg)) {
      setResult(checkContrast(normalizeHex(fg), normalizeHex(bg)));
    } else {
      setResult(null);
    }
  }

  function handleForegroundChange(hex: string) {
    setForeground(hex);
    calculate(hex, background);
  }

  function handleBackgroundChange(hex: string) {
    setBackground(hex);
    calculate(foreground, hex);
  }

  function handlePickColor(target: 'fg' | 'bg') {
    chrome.runtime.sendMessage({ type: 'PICK_COLOR' });

    // Listen for the picked color response
    const listener = (message: { type: string; hex?: string }) => {
      if (message.type === 'COLOR_PICKED' && message.hex) {
        if (target === 'fg') {
          handleForegroundChange(message.hex);
        } else {
          handleBackgroundChange(message.hex);
        }
        chrome.runtime.onMessage.removeListener(listener);
      }
    };
    chrome.runtime.onMessage.addListener(listener);
  }

  function swap() {
    const newFg = background;
    const newBg = foreground;
    setForeground(newFg);
    setBackground(newBg);
    calculate(newFg, newBg);
  }

  return (
    <div className="space-y-4">
      <p className="text-xs text-gray-500">
        Check color contrast ratios against WCAG AA and AAA thresholds.
      </p>

      <ColorPicker
        label="Foreground"
        value={foreground}
        onChange={handleForegroundChange}
        onPick={() => handlePickColor('fg')}
      />

      <div className="flex justify-center">
        <button
          onClick={swap}
          className="text-xs text-gray-400 hover:text-gray-600 py-1 px-3 border border-gray-200 rounded-full"
        >
          ↕ Swap
        </button>
      </div>

      <ColorPicker
        label="Background"
        value={background}
        onChange={handleBackgroundChange}
        onPick={() => handlePickColor('bg')}
      />

      {/* Results */}
      {result && (
        <div className="space-y-3">
          {/* Ratio Display */}
          <div className="text-center py-3">
            <div className="text-3xl font-bold text-gray-900">{result.ratio}:1</div>
            <div className="text-xs text-gray-500 mt-1">Contrast Ratio</div>
          </div>

          {/* Preview */}
          <div
            className="rounded-lg p-4 text-center font-medium"
            style={{ backgroundColor: background, color: foreground }}
          >
            Sample Text Preview
          </div>

          {/* Pass/Fail Grid */}
          <div className="grid grid-cols-2 gap-2">
            <PassBadge label="AA Normal" pass={result.aa_normal} threshold="4.5:1" />
            <PassBadge label="AA Large" pass={result.aa_large} threshold="3:1" />
            <PassBadge label="AAA Normal" pass={result.aaa_normal} threshold="7:1" />
            <PassBadge label="AAA Large" pass={result.aaa_large} threshold="4.5:1" />
          </div>
        </div>
      )}
    </div>
  );
}

function PassBadge({ label, pass, threshold }: { label: string; pass: boolean; threshold: string }) {
  return (
    <div
      className={`rounded-lg border p-2 text-center ${
        pass
          ? 'bg-green-50 border-green-200 text-green-700'
          : 'bg-red-50 border-red-200 text-red-700'
      }`}
    >
      <div className="text-sm font-bold">{pass ? 'PASS' : 'FAIL'}</div>
      <div className="text-[10px]">{label}</div>
      <div className="text-[10px] opacity-60">{threshold}</div>
    </div>
  );
}
