import { OperatorPortrait } from '../../../components/OperatorPortrait';
import { StatusBadge } from '../../../components/StatusBadge';
import type { BaseRoomAssignment, FactoryProduct } from '../../../core/base/types';
import type { Operator } from '../../../core/operators/types';

interface RoomAssignmentCardProps {
  room: BaseRoomAssignment;
  operatorMap: ReadonlyMap<string, Operator>;
  e2Set: ReadonlySet<string>;
}

const PRODUCT_BADGE_LABEL: Record<FactoryProduct, string> = {
  GOLD: 'Pure Gold',
  EXP: 'Battle Record',
  ORIGINIUM: 'Originium',
};

const PRODUCT_TONE: Record<FactoryProduct, 'amber' | 'cyan' | 'crimson'> = {
  GOLD: 'amber',
  EXP: 'cyan',
  ORIGINIUM: 'crimson',
};

export function RoomAssignmentCard({ room, operatorMap, e2Set }: RoomAssignmentCardProps) {
  const outputLabels: string[] = [];
  if (room.dailyOutput.lmd > 0) {
    outputLabels.push(`~${room.dailyOutput.lmd.toLocaleString()} LMD`);
  }
  if (room.dailyOutput.exp > 0) {
    outputLabels.push(`~${room.dailyOutput.exp.toLocaleString()} EXP`);
  }
  if (room.dailyOutput.gold > 0) {
    outputLabels.push(`~${room.dailyOutput.gold} Gold`);
  }

  return (
    <div className="border border-white/10 bg-[#14171D]/90 p-3 transition-colors hover:border-white/20">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/8 pb-2">
        <div className="flex items-center gap-2">
          <h4 className="font-display text-sm font-bold uppercase tracking-wider text-[#ECEEF2]">
            {room.roomName}
          </h4>
          {room.productionType && (
            <StatusBadge
              label={PRODUCT_BADGE_LABEL[room.productionType]}
              tone={PRODUCT_TONE[room.productionType]}
            />
          )}
        </div>
        <div className="flex items-center gap-2">
          {outputLabels.length > 0 && (
            <span className="font-mono text-[11px] font-semibold text-slate-300">
              {outputLabels.join(' · ')}
            </span>
          )}
          <StatusBadge
            label={`+${room.efficiencyBonus}%`}
            tone={room.efficiencyBonus >= 75 ? 'amber' : room.efficiencyBonus > 0 ? 'cyan' : 'slate'}
          />
        </div>
      </div>

      {/* Assigned Operators */}
      <div className="mt-2.5 flex flex-wrap gap-2">
        {room.operatorIds.length === 0 ? (
          <span className="font-mono text-xs text-slate-500">
            No eligible operators available for this slot
          </span>
        ) : (
          room.operatorIds.map((opId) => {
            const op = operatorMap.get(opId);
            const isE2 = e2Set.has(opId);
            return (
              <div
                key={opId}
                className="flex items-center gap-2 border border-white/10 bg-[#1E222A] px-2 py-1"
              >
                <div className="h-8 w-8 shrink-0 overflow-hidden border border-white/15 bg-[#0F1116]">
                  <OperatorPortrait operatorId={opId} operatorName={op?.name ?? opId} />
                </div>
                <div className="min-w-0">
                  <div className="truncate font-display text-xs font-bold text-[#ECEEF2]">
                    {op?.name ?? opId}
                  </div>
                  <div className="flex items-center gap-1 font-mono text-[10px] text-slate-400">
                    <span>{op ? `${op.rarity}★` : ''}</span>
                    {isE2 && <span className="text-[#7CC4E4]">E2</span>}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Applied Combos & Synergy Explanation */}
      <div className="mt-2.5 space-y-1">
        {room.appliedCombos.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {room.appliedCombos.map((combo) => (
              <StatusBadge key={combo.id} label={`${combo.name} (+${combo.bonus}%)`} tone="amber" />
            ))}
          </div>
        )}
        <p className="text-[11px] leading-relaxed text-slate-400">{room.synergySummary}</p>
      </div>
    </div>
  );
}
