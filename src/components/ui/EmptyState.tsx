import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { EmptyIllustration } from "@/components/ui/EmptyStateIllustrations";

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  actionLabel?: string;
  actionHref?: string;
  illustration?: "chart" | "goals" | "transactions" | "default";
  compact?: boolean;
  className?: string;
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  actionHref,
  illustration = "default",
  compact = false,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-2xl border border-dashed border-border/90 bg-elevated/80 text-center",
        compact ? "px-5 py-8" : "px-6 py-12",
        className
      )}
    >
      <EmptyIllustration variant={illustration} />
      <span className="sr-only">
        <Icon aria-hidden="true" />
      </span>
      <h3 className="font-display text-sm font-semibold text-ink">{title}</h3>
      <p className="mt-1 max-w-sm text-sm leading-relaxed text-muted">
        {description}
      </p>
      {actionLabel && actionHref ? (
        <Link
          href={actionHref}
          className="mt-4 inline-flex min-h-10 items-center justify-center rounded-xl bg-primary px-4 py-2 text-sm font-medium text-white shadow-xs transition-all hover:bg-forest"
        >
          {actionLabel}
        </Link>
      ) : null}
    </div>
  );
}
