import { memo, useEffect, useState } from 'react';
import { ArrowUpCircle, Clock, History, Trash2, X } from 'lucide-react';
import { RARITY_COLORS } from '../../../core/assets/operatorAssets';
import type { ISRunRecord, ISTheme } from '../../../core/is/types';
import type { Operator } from '../../../core/operators/types';
import { OperatorPortrait } from '../../../components/OperatorPortrait';
import { StatusBadge } from '../../../components/StatusBadge';

interface RunHistoryModalProps {
  isOpen: boolean;
  runs: ISRunRecord[];
  themes: ISTheme[];
  operatorsById: ReadonlyMap<string, Operator>;
  onDeleteRun: (runId: string) => void;
  onClose: () => void;
}

function formatRunTimestamp(iso: string | null | undefined): string {
  if (!iso) return 'Unknown';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Unknown';
  return date.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Modal displaying recorded IS runs with operators used, start/end timestamps
 * (supporting null), outcome badges, and per-record deletion with confirmation.
 */
export const RunHistoryModal = memo(function RunHistoryModal({
  isOpen,
  runs,
  themes,
  operatorsById,
  onDeleteRun,
  onClose,
}: RunHistoryModalProps) {
  const [confirmingDeleteId, setConfirmingDeleteId] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setConfirmingDeleteId(null);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="IS Run History"
      onKeyDown={(e) => {
        if (e.key === 'Escape') onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
    >
      <div className="flex max-h-[85vh] w-full max-w-3xl flex-col border border-[#49A4CC]/45 bg-[#1A1C21] shadow-2xl">
        <header className="flex items-center justify-between border-b border-white/10 bg-[#1B1D22] px-4 py-3">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-[#7CC4E4]" />
            <h3 className="font-mono text-sm font-bold uppercase tracking-wider text-slate-100">
              Run History ({runs.length})
            </h3>
          </div>
          <button
            type="button"
            aria-label="Close run history"
            onClick={onClose}
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center border border-white/15 text-slate-300 hover:border-[#49A4CC] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="flex-1 space-y-3 overflow-y-auto p-4">
          {runs.length === 0 ? (
            <div className="chamfer-sm border border-dashed border-white/15 bg-black/30 p-8 text-center font-mono text-xs text-slate-400">
              No recorded runs yet. Start a new run after finishing one to log it here.
            </div>
          ) : (
            runs.map((run) => {
              const theme = themes.find((t) => t.id === run.themeId);
              const squad = theme?.squads.find((s) => s.id === run.squadId) ?? null;
              const openingSet = new Set(run.openingOperatorIds ?? []);
              const isConfirming = confirmingDeleteId === run.id;

              return (
                <article
                  key={run.id}
                  data-testid={`run-history-item-${run.id}`}
                  className="chamfer-sm border border-white/15 bg-black/40 p-3.5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2 border-b border-white/10 pb-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge
                        label={run.outcome === 'win' ? 'WIN' : 'LOSS'}
                        tone={run.outcome === 'win' ? 'cyan' : 'crimson'}
                      />
                      {run.ending && <StatusBadge label={run.ending} tone="amber" />}
                      <span className="font-mono text-xs font-bold text-slate-100">
                        {theme?.shortName ?? run.themeId.toUpperCase()}
                      </span>
                      {squad && (
                        <span className="inline-flex items-center gap-1.5 font-mono text-xs text-slate-300">
                          <img
                            src={`${import.meta.env.BASE_URL}${squad.iconPath}`}
                            alt={squad.name}
                            className="h-4 w-4 object-contain"
                          />
                          {squad.name}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      {isConfirming ? (
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono text-[11px] text-rose-300">
                            Delete record?
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteRun(run.id);
                              setConfirmingDeleteId(null);
                            }}
                            className="inline-flex min-h-[30px] cursor-pointer items-center border border-rose-500/70 bg-rose-500/20 px-2.5 py-1 font-mono text-[11px] font-bold text-rose-200 hover:bg-rose-500/35"
                          >
                            Confirm Delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmingDeleteId(null)}
                            className="inline-flex min-h-[30px] cursor-pointer items-center border border-white/20 bg-black/40 px-2.5 py-1 font-mono text-[11px] text-slate-300 hover:bg-white/10"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          aria-label={`Delete run ${run.id}`}
                          onClick={() => setConfirmingDeleteId(run.id)}
                          className="inline-flex min-h-[30px] cursor-pointer items-center gap-1 border border-rose-500/50 bg-rose-500/10 px-2.5 py-1 font-mono text-[11px] font-semibold text-rose-300 hover:bg-rose-500/20"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 font-mono text-[11px] text-slate-400">
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 text-slate-500" />
                      Started: <span className="text-slate-200">{formatRunTimestamp(run.startedAt)}</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 text-slate-500" />
                      Ended: <span className="text-slate-200">{formatRunTimestamp(run.endedAt)}</span>
                    </span>
                  </div>

                  <div className="mt-3">
                    {run.recruited.length === 0 ? (
                      <p className="font-mono text-[11px] text-slate-500">
                        No operators recorded in this run.
                      </p>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        {run.recruited.map((entry) => {
                          const op = operatorsById.get(entry.operatorId);
                          if (!op) return null;
                          const rarityStyle = RARITY_COLORS[op.rarity];
                          const isStarter = openingSet.has(entry.operatorId);
                          return (
                            <div
                              key={entry.operatorId}
                              className={`flex items-center gap-2 border bg-black/50 px-2 py-1 ${rarityStyle.border}`}
                            >
                              <div className="h-7 w-7 shrink-0 overflow-hidden bg-black/60">
                                <OperatorPortrait operatorId={op.id} operatorName={op.name} />
                              </div>
                              <div className="min-w-0">
                                <p className="font-mono text-[11px] font-bold text-slate-100">
                                  {op.name}
                                </p>
                                <p className="flex items-center gap-1 font-mono text-[10px] text-slate-400">
                                  <span>{op.rarity}★</span>
                                  {isStarter && (
                                    <span className="border border-[#49A4CC]/40 bg-[#2B7A9E]/25 px-1 text-[9px] font-bold text-[#BEE3F5]">
                                      STARTER
                                    </span>
                                  )}
                                  {entry.upgraded && (
                                    <span className="inline-flex items-center gap-0.5 text-amber-300">
                                      <ArrowUpCircle className="h-2.5 w-2.5" />
                                      E2
                                    </span>
                                  )}
                                </p>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </article>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
});
