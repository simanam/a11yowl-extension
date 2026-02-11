interface Props {
  score: number | null;
  size?: 'sm' | 'lg';
}

export default function ScoreGauge({ score, size = 'sm' }: Props) {
  const isLg = size === 'lg';
  const dim = isLg ? 'w-16 h-16' : 'w-10 h-10';
  const textSize = isLg ? 'text-lg' : 'text-xs';
  const strokeW = isLg ? 4 : 3;

  if (score === null) {
    return (
      <div className={`${dim} rounded-full border-2 border-gray-200 flex items-center justify-center text-xs text-gray-400`}>
        --
      </div>
    );
  }

  const radius = 16;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;

  const color =
    score >= 80 ? '#22c55e' :
    score >= 50 ? '#eab308' :
    '#ef4444';

  return (
    <div className={`relative ${dim}`}>
      <svg className={`${dim} -rotate-90`} viewBox="0 0 40 40">
        <circle
          cx="20" cy="20" r={radius}
          fill="none"
          stroke="#e5e7eb"
          strokeWidth={strokeW}
        />
        <circle
          cx="20" cy="20" r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeW}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
        />
      </svg>
      <div className={`absolute inset-0 flex items-center justify-center ${textSize} font-bold text-gray-900`}>
        {score}
      </div>
    </div>
  );
}
