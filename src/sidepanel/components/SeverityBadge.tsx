const SEVERITY_STYLES: Record<string, string> = {
  critical: 'bg-red-100 text-red-800 border-red-200',
  high: 'bg-orange-100 text-orange-800 border-orange-200',
  medium: 'bg-amber-100 text-amber-800 border-amber-200',
  low: 'bg-blue-100 text-blue-800 border-blue-200',
};

interface Props {
  severity: string;
}

export default function SeverityBadge({ severity }: Props) {
  return (
    <span
      className={`inline-flex items-center text-[10px] font-bold uppercase px-1.5 py-0.5 rounded border ${
        SEVERITY_STYLES[severity] || SEVERITY_STYLES.low
      }`}
    >
      {severity}
    </span>
  );
}
