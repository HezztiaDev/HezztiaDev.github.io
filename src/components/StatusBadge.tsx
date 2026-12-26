type BadgeTone = 'cyan' | 'amber' | 'slate' | 'crimson';

interface StatusBadgeProps {
  label: string;
  tone?: BadgeTone;
}

const TONE_CLASSES: Record<BadgeTone, string> = {
  cyan: 'bg-[#0098DC] text-white',
  amber: 'bg-[#FF6B00] text-white',
  crimson: 'bg-red-600 text-white',
  slate: 'bg-[#2A2D35] text-slate-200',
};

export function StatusBadge({ label, tone = 'slate' }: StatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider ${TONE_CLASSES[tone]}`}
    >
      {label}
    </span>
  );
}
