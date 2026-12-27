import type { ButtonHTMLAttributes, ReactNode } from 'react';

type ButtonVariant = 'primary' | 'secondary' | 'danger';

interface TacticalButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  children: ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'border-[#49A4CC]/45 border-l-[3px] border-l-[#7CC4E4] bg-[#2B7A9E] text-[#F1F5F8] hover:border-[#6EC1E4]/70 hover:bg-[#3289B0] active:bg-[#236583]',
  secondary:
    'border-white/15 border-l-[3px] border-l-slate-400/60 bg-[#252830] text-[#E2E5EB] hover:border-white/30 hover:border-l-[#7CC4E4] hover:bg-[#2E323C] active:bg-[#1E2128]',
  danger:
    'border-[#D16B62]/45 border-l-[3px] border-l-[#E89890] bg-[#9B3B33] text-[#FAF0EF] hover:border-[#E89890]/75 hover:bg-[#AE443B] active:bg-[#7F2E28]',
};

export function TacticalButton({
  variant = 'primary',
  className = '',
  children,
  ...props
}: TacticalButtonProps) {
  return (
    <button
      className={`ak-tactical-btn inline-flex min-h-[40px] cursor-pointer items-center justify-center gap-2 border px-4 py-2 font-display text-[13px] font-bold uppercase tracking-[0.08em] disabled:cursor-not-allowed disabled:opacity-40 ${VARIANT_CLASSES[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
