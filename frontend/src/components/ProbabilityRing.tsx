const RADIUS = 15
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

export function ProbabilityRing({ probability }: { probability: number }) {
  const arc = (CIRCUMFERENCE * Math.max(0, Math.min(100, probability))) / 100
  return (
    <svg
      className="ring"
      width="40"
      height="40"
      viewBox="0 0 40 40"
      role="img"
      aria-label={`${probability}% probability`}
    >
      <circle cx="20" cy="20" r={RADIUS} fill="none" stroke="var(--track)" strokeWidth="4" />
      <circle
        cx="20"
        cy="20"
        r={RADIUS}
        fill="none"
        stroke="var(--cerulean)"
        strokeWidth="4"
        strokeLinecap="round"
        strokeDasharray={`${arc} ${CIRCUMFERENCE}`}
        transform="rotate(-90 20 20)"
      />
      <text
        x="20"
        y="24"
        textAnchor="middle"
        fontFamily="var(--font-mono)"
        fontSize="10"
        fontWeight="600"
        fill="var(--ink)"
      >
        {probability}%
      </text>
    </svg>
  )
}
