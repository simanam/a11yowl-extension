interface Props {
  id: string;
  label: string;
  description?: string;
  active: boolean;
  onToggle: (enabled: boolean) => void;
}

export default function SimulatorToggle({ id, label, description, active, onToggle }: Props) {
  return (
    <label
      htmlFor={id}
      className={`flex items-center justify-between p-2.5 rounded-lg cursor-pointer transition-colors ${
        active ? 'bg-[#c93a30]/10 border border-[#c93a30]/20' : 'hover:bg-gray-50'
      }`}
    >
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-gray-900">{label}</p>
        {description && (
          <p className="text-[10px] text-gray-500 mt-0.5">{description}</p>
        )}
      </div>
      <div className="relative ml-3">
        <input
          type="checkbox"
          id={id}
          checked={active}
          onChange={(e) => onToggle(e.target.checked)}
          className="sr-only"
        />
        <div
          className={`w-9 h-5 rounded-full transition-colors ${
            active ? 'bg-[#c93a30]' : 'bg-gray-300'
          }`}
        >
          <div
            className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${
              active ? 'translate-x-4' : 'translate-x-0.5'
            }`}
          />
        </div>
      </div>
    </label>
  );
}
