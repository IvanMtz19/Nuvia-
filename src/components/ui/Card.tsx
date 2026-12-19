import type { ReactNode } from "react";
import { cn } from "@/lib/utils/cn";

export type CardElevation = "base" | "raised" | "tinted" | "warm" | "subtle";

interface CardProps {
  children: ReactNode;
  className?: string;
  elevation?: CardElevation;
  interactive?: boolean;
}

export function Card({
  children,
  className,
  elevation = "base",
  interactive = false,
}: CardProps) {
  return (
    <div
      className={cn(
        "rounded-[var(--radius-card)] border p-5 sm:p-6",
        interactive && "nuvia-card-hover",
        !interactive &&
          "transition-[box-shadow,border-color] duration-200",
        elevation === "base" &&
          "border-border-subtle bg-surface shadow-[var(--shadow-card-soft)]",
        elevation === "raised" &&
          "border-border/80 bg-surface shadow-[var(--shadow-card-elevated)]",
        elevation === "tinted" &&
          "border-secondary/28 shadow-[var(--shadow-card-soft)] [background:var(--gradient-surface-mint)]",
        elevation === "warm" &&
          "border-warm/28 shadow-[var(--shadow-card-soft)] [background:var(--gradient-surface-warm)]",
        elevation === "subtle" &&
          "border-border-subtle bg-elevated shadow-[var(--shadow-card-flat)]",
        className
      )}
    >
      {children}
    </div>
  );
}

interface CardHeaderProps {
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}

export function CardHeader({
  title,
  description,
  action,
  className,
}: CardHeaderProps) {
  return (
    <div
      className={cn(
        "mb-5 flex items-start justify-between gap-4",
        className
      )}
    >
      <div className="min-w-0">
        <h2 className="font-display text-[16px] leading-snug font-semibold tracking-normal text-ink">
          {title}
        </h2>
        {description ? (
          <p className="mt-1 text-xs leading-relaxed text-muted sm:text-[13px]">
            {description}
          </p>
        ) : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
