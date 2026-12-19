export function EmptyIllustration({
  variant = "default",
}: {
  variant?: "chart" | "goals" | "transactions" | "default";
}) {
  if (variant === "goals") {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 120 88"
        className="mb-3 h-20 w-28"
        fill="none"
      >
        <circle cx="60" cy="44" r="34" fill="#E9F3EE" />
        <circle cx="60" cy="44" r="23" stroke="#6AA387" strokeWidth="2" strokeDasharray="4 4" />
        <circle cx="60" cy="44" r="12" fill="#195E4A" />
        <path
          d="M60 44L83 21"
          stroke="#D89A4B"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        <circle cx="84" cy="20" r="4" fill="#D89A4B" />
      </svg>
    );
  }

  if (variant === "chart") {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 120 88"
        className="mb-3 h-20 w-28"
        fill="none"
      >
        <rect x="14" y="16" width="92" height="58" rx="14" fill="#E9F3EE" />
        <rect x="28" y="44" width="12" height="20" rx="4" fill="#6AA387" opacity="0.55" />
        <rect x="46" y="34" width="12" height="30" rx="4" fill="#195E4A" opacity="0.8" />
        <rect x="64" y="40" width="12" height="24" rx="4" fill="#6AA387" opacity="0.55" />
        <rect x="82" y="26" width="12" height="38" rx="4" fill="#195E4A" />
        <path
          d="M28 36C42 26 56 32 68 24C76 19 86 20 94 18"
          stroke="#D89A4B"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 120 88"
      className="mb-3 h-20 w-28"
      fill="none"
    >
      <rect x="20" y="16" width="80" height="56" rx="14" fill="#E9F3EE" />
      <rect x="32" y="30" width="38" height="6" rx="3" fill="#195E4A" opacity="0.7" />
      <rect x="32" y="42" width="56" height="5" rx="2.5" fill="#6AA387" opacity="0.45" />
      <rect x="32" y="53" width="44" height="5" rx="2.5" fill="#6AA387" opacity="0.35" />
      <circle cx="88" cy="26" r="8" fill="#D89A4B" opacity="0.85" />
    </svg>
  );
}
