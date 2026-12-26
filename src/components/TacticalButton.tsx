import type { ButtonHTMLAttributes, ReactNode } from 'react';

type ButtonVariant = 'primary' | 'secondary' | 'danger';

interface TacticalButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  children: ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-[#0098DC] text-white hover:bg-[#19AAEA] active:bg-[#007EB8] border-[#38BDF8]/40 font-semibold shadow-sm',
  secondary:
    'bg-[#2A2D35] text-slate-100 hover:bg-[#353944] active:bg-[#22252C] border-white/15',
  danger:
    'bg-[#C2410C] text-white hover:bg-[#D95300] active:bg-[#9A3412] border-[#FB923C]/40 font-semibold',
};

export function TacticalButton({
  variant = 'primary',
  className = '',
  children,
  ...props
}: TacticalButtonProps) {
  return (
    <button
      className={`inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-2 border px-4 py-2 text-xs font-semibold uppercase tracking-wider transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${VARIANT_CLASSES[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
