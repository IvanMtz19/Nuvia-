import type { ReactNode } from "react";

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  action?: ReactNode;
}

export function PageHeader({ title, subtitle, action }: PageHeaderProps) {
  return (
    <header className="mb-4 flex flex-col gap-3 sm:mb-6 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0 pe-22 lg:pe-0">
        <h1 className="font-display text-xl leading-tight font-bold tracking-normal text-ink sm:text-2xl lg:text-[28px]">
          {title}
        </h1>
        {subtitle ? (
          <p className="mt-0.5 text-xs text-muted sm:mt-1 sm:text-sm">
            {subtitle}
          </p>
        ) : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </header>
  );
}
