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
  cyan: 'bg-[#0098DC]',
  amber: 'bg-[#C2410C]',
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
      className={`flex flex-col overflow-hidden border border-white/15 bg-[#1B1D22]/92 shadow-xl backdrop-blur-md ${className}`}
    >
      {(title || rightSlot) && (
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#22252B] px-4 py-3 text-white sm:px-5">
          <div className="flex items-center gap-3">
            <span className={`h-6 w-1.5 shrink-0 ${ACCENT_BAR[accent]}`} />
            <div>
              {title && (
                <h2 className="font-display text-lg font-extrabold uppercase tracking-wide leading-tight text-white">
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
