type BadgeTone = 'cyan' | 'amber' | 'slate' | 'crimson';

interface StatusBadgeProps {
  label: string;
  tone?: BadgeTone;
}

const TONE_CLASSES: Record<BadgeTone, string> = {
  cyan: 'border-[#49A4CC]/40 bg-[#2B7A9E]/35 text-[#BEE3F5]',
  amber: 'border-[#CF9634]/45 bg-[#CF9634]/20 text-[#F2D18A]',
  crimson: 'border-[#C95A4F]/45 bg-[#9B3B33]/40 text-[#F7C7C2]',
  slate: 'border-white/15 bg-[#252830] text-slate-200',
};

export function StatusBadge({ label, tone = 'slate' }: StatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center border px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider ${TONE_CLASSES[tone]}`}
    >
      {label}
    </span>
  );
}
