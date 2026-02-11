import { IconArrowLeft } from './Icons.tsx';

interface Props {
  title: string;
  onBack: () => void;
}

export default function PageHeader({ title, onBack }: Props) {
  return (
    <div className="flex items-center gap-3 px-5 py-4 border-b border-gray-200">
      <button
        onClick={onBack}
        className="p-1 -ml-1 rounded-lg hover:bg-gray-100 transition-colors"
        aria-label="Back to menu"
      >
        <IconArrowLeft className="w-5 h-5 text-gray-600" />
      </button>
      <h2 className="text-base font-semibold text-gray-900">{title}</h2>
    </div>
  );
}
