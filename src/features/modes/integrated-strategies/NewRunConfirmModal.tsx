import { Trash2, Trophy, X, XCircle } from 'lucide-react';
import type { ISRunOutcome } from '../../../core/is/types';
import { TacticalButton } from '../../../components/TacticalButton';

interface NewRunConfirmModalProps {
  isOpen: boolean;
  recruitedCount: number;
  squadName: string | null;
  onResolve: (action: ISRunOutcome | 'delete') => void;
  onCancel: () => void;
}

/**
 * Confirmation modal shown when starting a New Run in Integrated Strategies.
 * Prompts the player with "Did you win? [YES] [NO] [DELETE]" so completed runs
 * are logged to run history or discarded.
 */
export function NewRunConfirmModal({
  isOpen,
  recruitedCount,
  squadName,
  onResolve,
  onCancel,
}: NewRunConfirmModalProps) {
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

          <div className="grid grid-cols-3 gap-2.5 pt-1">
            <TacticalButton
              variant="primary"
              onClick={() => onResolve('win')}
              className="w-full justify-center"
            >
              <Trophy className="h-4 w-4" />
              YES
            </TacticalButton>
            <TacticalButton
              variant="secondary"
              onClick={() => onResolve('loss')}
              className="w-full justify-center"
            >
              <XCircle className="h-4 w-4" />
              NO
            </TacticalButton>
            <TacticalButton
              variant="danger"
              onClick={() => onResolve('delete')}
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
