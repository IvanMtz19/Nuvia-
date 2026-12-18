import { cn } from "@/lib/utils/cn";

interface NuviaLogoProps {
  className?: string;
  showWordmark?: boolean;
}

export function NuviaLogo({
  className,
  showWordmark = true,
}: NuviaLogoProps) {
  return (
    <div className={cn("inline-flex items-center gap-2.5", className)}>
      <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-white shadow-xs">
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="size-5"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M5 17V7l7 10V7" />
          <path d="M16 17c2.5 0 4-2 4-5.5C20 8.5 18 7 16 7" />
        </svg>
      </span>
      {showWordmark ? (
        <span className="text-lg font-semibold tracking-tight text-ink">
          Nuvia
        </span>
      ) : null}
    </div>
  );
}
