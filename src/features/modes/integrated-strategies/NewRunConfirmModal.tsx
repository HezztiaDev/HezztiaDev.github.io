import { useEffect, useState } from 'react';
import { Trash2, Trophy, X, XCircle } from 'lucide-react';
import type { ISRunOutcome, ISThemeId } from '../../../core/is/types';
import { TacticalButton } from '../../../components/TacticalButton';

const IS_ENDINGS_BY_THEME: Record<ISThemeId, readonly string[]> = {
  is2: [
    'Ending 1 (The Point of No Return)',
    'Ending 2 (All I Ask You)',
    'Ending 3 (Grand Opening)',
    'Ending 4 (New Chapter)',
  ],
  is3: [
    'Ending 1 (Curse of Cognition)',
    "Ending 2 (Fate's Favored Child)",
    'Ending 3 (Destiny of We Many)',
    'Ending 4 (Stella Caerula)',
  ],
  is4: [
    'Ending 1 (Lofty Silverfrost)',
    "Ending 2 (Sami's Entropy)",
    'Ending 3 (Gardener)',
    'Ending 4 (Sands of Time)',
  ],
  is5: [
    'Ending 1 (The End?)',
    'Ending 2 (Twin Crowns)',
    'Ending 3 (City of Angels)',
    'Ending 4 (Wisdom of Kaśjñāna)',
    'Ending 5 (Impeccable Day)',
  ],
  is6: [
    'Ending 1 (Orderly Placation)',
    'Ending 2 (Scroll of Scars)',
    'Ending 3 (The Sui Strategist)',
    'Ending 4 (The Last Hunt)',
  ],
  is7: [
    'Ending 1 (REBOOT)',
    'Ending 2 (RESHAPE)',
    'Ending 3 (RECONCILE)',
  ],
};

interface NewRunConfirmModalProps {
  isOpen: boolean;
  themeId: ISThemeId;
  recruitedCount: number;
  squadName: string | null;
  onResolve: (action: ISRunOutcome | 'delete', ending: string | null) => void;
  onCancel: () => void;
}

/**
 * Confirmation modal shown when starting a New Run in Integrated Strategies.
 * Prompts the player with "Did you win? [YES] [NO] [DELETE]" and an optional
 * Ending selector so completed runs are logged to run history or discarded.
 */
export function NewRunConfirmModal({
  isOpen,
  themeId,
  recruitedCount,
  squadName,
  onResolve,
  onCancel,
}: NewRunConfirmModalProps) {
  const [selectedEnding, setSelectedEnding] = useState<string | null>(null);
  const endingOptions = IS_ENDINGS_BY_THEME[themeId];

  useEffect(() => {
    if (!isOpen) {
      setSelectedEnding(null);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="New Run Confirmation"
      onKeyDown={(e) => {
        if (e.key === 'Escape') onCancel();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-md border border-[#49A4CC]/45 bg-[#1A1C21] shadow-2xl">
        <header className="flex items-center justify-between border-b border-white/10 bg-[#1B1D22] px-4 py-3">
          <h3 className="font-mono text-sm font-bold uppercase tracking-wider text-slate-100">
            Start New Run
          </h3>
          <button
            type="button"
            aria-label="Cancel new run"
            onClick={onCancel}
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center border border-white/15 text-slate-300 hover:border-[#49A4CC] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="space-y-4 p-5">
          <div className="space-y-1">
            <p className="font-mono text-lg font-bold text-slate-100">Did you win?</p>
            <p className="font-mono text-xs text-slate-400">
              {squadName ? `${squadName} · ` : ''}
              {recruitedCount} {recruitedCount === 1 ? 'operator' : 'operators'} recruited
            </p>
          </div>

          <div className="space-y-1.5">
            <span className="block font-mono text-[11px] uppercase tracking-wider text-slate-400">
              Ending (Optional)
            </span>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Ending achieved">
              {endingOptions.map((ending) => {
                const selected = selectedEnding === ending;
                return (
                  <button
                    key={ending}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setSelectedEnding(selected ? null : ending)}
                    className={`min-h-[34px] cursor-pointer border px-2.5 py-1 font-mono text-xs font-semibold transition-colors ${
                      selected
                        ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                        : 'border-white/15 bg-black/40 text-slate-300 hover:border-white/35 hover:bg-white/5'
                    }`}
                  >
                    {ending}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5 pt-1">
            <TacticalButton
              variant="primary"
              onClick={() => onResolve('win', selectedEnding)}
              className="w-full justify-center"
            >
              <Trophy className="h-4 w-4" />
              YES
            </TacticalButton>
            <TacticalButton
              variant="secondary"
              onClick={() => onResolve('loss', selectedEnding)}
              className="w-full justify-center"
            >
              <XCircle className="h-4 w-4" />
              NO
            </TacticalButton>
            <TacticalButton
              variant="danger"
              onClick={() => onResolve('delete', null)}
              className="w-full justify-center"
            >
              <Trash2 className="h-4 w-4" />
              DELETE
            </TacticalButton>
          </div>
        </div>
      </div>
    </div>
  );
}
