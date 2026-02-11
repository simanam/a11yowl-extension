import { isValidHex } from '../../lib/color-utils.ts';

interface Props {
  label: string;
  value: string;
  onChange: (hex: string) => void;
  onPick: () => void;
}

export default function ColorPicker({ label, value, onChange, onPick }: Props) {
  const valid = isValidHex(value);

  return (
    <div>
      <label className="text-xs font-medium text-gray-700 mb-1 block">{label}</label>
      <div className="flex gap-2 items-center">
        <div
          className="w-10 h-10 rounded-lg border border-gray-300 shrink-0"
          style={{ backgroundColor: valid ? value : '#fff' }}
        />
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="#000000"
          className={`flex-1 px-3 py-2 text-sm border rounded-lg font-mono ${
            valid ? 'border-gray-300' : 'border-red-300'
          }`}
        />
        <button
          onClick={onPick}
          title="Pick color from page"
          className="px-3 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 text-sm"
        >
          💧
        </button>
      </div>
    </div>
  );
}
