import { cn } from "@/lib/utils/cn";

interface NuviaLogoProps {
  className?: string;
  showWordmark?: boolean;
  inverted?: boolean;
}

export function NuviaLogo({
  className,
  showWordmark = true,
  inverted = false,
}: NuviaLogoProps) {
  return (
    <div className={cn("inline-flex items-center gap-2.5", className)}>
      <span
        className={cn(
          "flex size-9 items-center justify-center rounded-xl shadow-xs",
          inverted
            ? "bg-white/14 text-white ring-1 ring-white/15"
            : "bg-forest text-white"
        )}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="size-5"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M5 17V7l7 10V7" />
          <path
            d="M16 17c2.5 0 4-2 4-5.5C20 8.5 18 7 16 7"
            stroke="#6FA386"
          />
        </svg>
      </span>
      {showWordmark ? (
        <span
          className={cn(
            "text-lg font-semibold tracking-tight",
            inverted ? "text-white" : "text-ink"
          )}
        >
          Nuvia
        </span>
      ) : null}
    </div>
  );
}
