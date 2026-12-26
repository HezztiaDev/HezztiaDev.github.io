import type { Profession } from '../core/operators/types';

interface ProfessionIconProps {
  profession: Profession;
  className?: string;
}

export function ProfessionIcon({ profession, className = 'h-4 w-4' }: ProfessionIconProps) {
  const src = `${import.meta.env.BASE_URL}assets/classes/class_${profession.toLowerCase()}.png`;

  return (
    <img
      src={src}
      alt={profession}
      title={profession}
      className={`inline-block shrink-0 object-contain ${className}`}
    />
  );
}
