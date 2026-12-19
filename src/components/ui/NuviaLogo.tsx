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
          "relative flex size-9 items-center justify-center overflow-hidden rounded-xl shadow-[0_6px_16px_-6px_rgba(9,36,29,0.5)]",
          inverted
            ? "bg-gradient-to-br from-[#217A5F] via-[#0F352B] to-[#081E18] ring-1 ring-mint/25"
            : "bg-gradient-to-br from-[#217A5F] via-[#0F352B] to-[#081E18]"
        )}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 512 512"
          className="size-8"
          fill="none"
        >
          <path
            d="M138 358V176c0-18 22-26 34-12l114 136c10 12 28 5 28-11v-76"
            stroke="#FFFFFF"
            strokeWidth="48"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M290 222c0-70 46-114 118-112-2 68-48 112-118 112Z"
            fill="#8BE0BA"
          />
          <path
            d="M312 202c22-22 46-44 74-70"
            stroke="#0F352B"
            strokeOpacity="0.34"
            strokeWidth="12"
            strokeLinecap="round"
          />
          <circle cx="358" cy="342" r="24" fill="#E2A452" />
        </svg>
      </span>
      {showWordmark ? (
        <span
          className={cn(
            "font-display text-[19px] font-bold tracking-normal",
            inverted ? "text-white" : "text-ink"
          )}
        >
          Nuvia
        </span>
      ) : null}
    </div>
  );
}
