import type { Operator, Profession } from '../operators/types';

export type SquadPreset = 'balanced' | 'chaos';

export interface SquadGeneratorOptions {
  squadSize: number;
  preset: SquadPreset;
  lockedSlots?: Array<Operator | null>;
  rng?: () => number;
}

export interface SquadGenerationResult {
  slots: Array<Operator | null>;
  warnings: string[];
}

const BALANCED_MINIMUMS: Array<{ profession: Profession; count: number }> = [
  { profession: 'Vanguard', count: 1 },
  { profession: 'Medic', count: 1 },
  { profession: 'Defender', count: 1 },
];

function pickRandomIndex(length: number, rng: () => number): number {
  return Math.floor(rng() * length);
}

function drawUnique(
  candidates: Operator[],
  usedIds: Set<string>,
  rng: () => number,
): Operator | null {
  const available = candidates.filter((op) => !usedIds.has(op.id));
  if (available.length === 0) return null;
  const chosen = available[pickRandomIndex(available.length, rng)];
  usedIds.add(chosen.id);
  return chosen;
}

export function generateRandomSquad(
  pool: Operator[],
  options: SquadGeneratorOptions,
): SquadGenerationResult {
  const size = Math.min(13, Math.max(1, options.squadSize));
  const rng = options.rng ?? Math.random;
  const warnings: string[] = [];

  const slots: Array<Operator | null> = Array.from({ length: size }, (_, idx) => {
    const locked = options.lockedSlots?.[idx] ?? null;
    return locked;
  });

  const usedIds = new Set<string>();
  for (const op of slots) {
    if (op) usedIds.add(op.id);
  }

  const openIndices = slots
    .map((op, idx) => (op === null ? idx : -1))
    .filter((idx) => idx !== -1);

  if (openIndices.length === 0) {
    return { slots, warnings };
  }

  // Enforce balanced minimums when requested
  if (options.preset === 'balanced') {
    for (const req of BALANCED_MINIMUMS) {
      const currentCount = slots.filter((op) => op?.profession === req.profession).length;
      const needed = Math.max(0, req.count - currentCount);

      for (let i = 0; i < needed; i++) {
        if (openIndices.length === 0) break;
        const classPool = pool.filter((op) => op.profession === req.profession);
        const picked = drawUnique(classPool, usedIds, rng);
        if (!picked) {
          warnings.push(`No available ${req.profession} operators in the selected pool.`);
          break;
        }
        const slotIdx = openIndices.shift()!;
        slots[slotIdx] = picked;
      }
    }
  }

  // Fill remaining open slots uniformly
  while (openIndices.length > 0) {
    const picked = drawUnique(pool, usedIds, rng);
    if (!picked) {
      warnings.push(
        `Pool only had enough unique operators for ${size - openIndices.length} of ${size} slots.`,
      );
      break;
    }
    const slotIdx = openIndices.shift()!;
    slots[slotIdx] = picked;
  }

  return { slots, warnings };
}

export function rerollSingleSlot(
  currentSlots: Array<Operator | null>,
  slotIndex: number,
  pool: Operator[],
  rng: () => number = Math.random,
): { slots: Array<Operator | null>; warning?: string } {
  if (slotIndex < 0 || slotIndex >= currentSlots.length) {
    return { slots: currentSlots };
  }

  const usedIds = new Set<string>();
  currentSlots.forEach((op, idx) => {
    if (op && idx !== slotIndex) usedIds.add(op.id);
  });

  const picked = drawUnique(pool, usedIds, rng);
  if (!picked) {
    return {
      slots: currentSlots,
      warning: 'No other unique operators available in the filtered pool to swap this slot.',
    };
  }

  const next = [...currentSlots];
  next[slotIndex] = picked;
  return { slots: next };
}
