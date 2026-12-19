import type { ReactNode } from "react";
import { cn } from "@/lib/utils/cn";

interface CardProps {
  children: ReactNode;
  className?: string;
  elevation?: "base" | "raised" | "tinted";
}

export function Card({ children, className, elevation = "base" }: CardProps) {
  return (
    <div
      className={cn(
        "rounded-2xl border p-5 sm:p-6 transition-[box-shadow,border-color,transform] duration-200",
        elevation === "base" &&
          "border-border/80 bg-surface shadow-[0_1px_2px_rgba(15,53,43,0.04),0_8px_24px_-12px_rgba(15,53,43,0.08)]",
        elevation === "raised" &&
          "border-border/70 bg-surface shadow-[0_2px_6px_rgba(15,53,43,0.05),0_14px_32px_-12px_rgba(15,53,43,0.12)]",
        elevation === "tinted" &&
          "border-secondary/30 bg-gradient-to-br from-surface via-surface to-soft/50 shadow-[0_1px_3px_rgba(15,53,43,0.04),0_10px_24px_-12px_rgba(15,53,43,0.08)]",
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
        <h2 className="font-display text-[15.5px] font-semibold tracking-tight text-ink">
          {title}
        </h2>
        {description ? (
          <p className="mt-0.5 text-xs sm:text-sm text-muted">{description}</p>
        ) : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
