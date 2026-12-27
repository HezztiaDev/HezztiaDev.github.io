import type { ReactNode } from 'react';

interface ChamferCardProps {
  title?: string;
  subtitle?: string;
  code?: string;
  rightSlot?: ReactNode;
  children?: ReactNode;
  className?: string;
  accent?: 'cyan' | 'amber' | 'slate';
}

const ACCENT_BAR: Record<NonNullable<ChamferCardProps['accent']>, string> = {
  cyan: 'bg-[#3B9AD0]',
  amber: 'bg-[#CF9634]',
  slate: 'bg-slate-400',
};

export function ChamferCard({
  title,
  subtitle,
  rightSlot,
  children,
  className = '',
  accent = 'cyan',
}: ChamferCardProps) {
  return (
    <section
      className={`relative flex flex-col overflow-hidden border border-white/12 bg-[#1A1C21]/90 shadow-xl backdrop-blur-md ${className}`}
    >
      {/* Subtle PRTS corner registration ticks */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-0 h-2 w-2 border-t border-l border-white/25"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute right-0 bottom-0 h-2 w-2 border-r border-b border-white/25"
      />
      {(title || rightSlot) && (
        <header className="ak-header-grid flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#23262E]/95 px-4 py-3 text-[#ECEEF2] sm:px-5">
          <div className="flex items-center gap-3">
            <span className={`h-5 w-1 shrink-0 ${ACCENT_BAR[accent]}`} />
            <div>
              {title && (
                <h2 className="font-display text-lg font-extrabold uppercase tracking-[0.06em] leading-tight text-[#ECEEF2]">
                  {title}
                </h2>
              )}
              {subtitle && <p className="text-xs font-medium text-slate-400">{subtitle}</p>}
            </div>
          </div>
          {rightSlot && <div className="flex items-center gap-2">{rightSlot}</div>}
        </header>
      )}
      {children && <div className="flex-1 p-4 sm:p-5">{children}</div>}
    </section>
  );
}
