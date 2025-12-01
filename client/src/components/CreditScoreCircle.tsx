export default function CreditScoreCircle({ score = 50 }: { score: number }) {
  const radius = 90;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (score / 100) * circumference;

  // Determine gradient ID based on score
  let gradientId = 'grad-low';
  if (score >= 70) {
    gradientId = 'grad-high';
  } else if (score >= 40) {
    gradientId = 'grad-mid';
  }

  return (
    <div className="py-16">
      <div className="relative inline-flex items-center justify-center w-full">
        <svg width="380" height="280" viewBox="0 0 380 280" className="drop-shadow-sm">
          <defs>
            <linearGradient id="grad-low" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#ef4444" />
              <stop offset="100%" stopColor="#f97316" />
            </linearGradient>
            <linearGradient id="grad-mid" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#eab308" />
              <stop offset="100%" stopColor="#84cc16" />
            </linearGradient>
            <linearGradient id="grad-high" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#84cc16" />
              <stop offset="100%" stopColor="#22c55e" />
            </linearGradient>
          </defs>

          {/* Background circle */}
          <circle
            cx="190"
            cy="140"
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth="12"
            className="text-muted"
            opacity="0.15"
          />

          {/* Progress arc */}
          <circle
            cx="190"
            cy="140"
            r={radius}
            fill="none"
            stroke={`url(#${gradientId})`}
            strokeWidth="12"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            className="transition-all duration-500"
            style={{
              transform: 'rotate(-90deg)',
              transformOrigin: '190px 140px',
            }}
          />
        </svg>

        {/* Center text */}
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <p className="text-base text-muted-foreground font-medium">Score</p>
          <p className="text-5xl font-bold">{score}%</p>
        </div>
      </div>
    </div>
  );
}
