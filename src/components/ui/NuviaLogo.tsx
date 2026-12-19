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
            ? "bg-white/12 ring-1 ring-white/15"
            : "bg-gradient-to-br from-primary to-forest-deep"
        )}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 36 36"
          className="size-6"
          fill="none"
        >
          <path
            d="M9 26V12c0-.9 1-1.3 1.6-.6l9.4 11V10.5"
            stroke="#FFFFFF"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M20 10.5c0-2.8 2.4-4.8 5.8-4.8 0 3.4-2.1 5.8-5.8 5.8"
            stroke="#8BE0BA"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="26.5" cy="25.5" r="2" fill="#D89A4B" />
        </svg>
      </span>
      {showWordmark ? (
        <span
          className={cn(
            "font-display text-[19px] font-semibold tracking-tight",
            inverted ? "text-white" : "text-ink"
          )}
        >
          Nuvia
        </span>
      ) : null}
    </div>
  );
}
