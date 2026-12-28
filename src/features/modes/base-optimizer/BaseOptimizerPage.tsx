import { useMemo, useState } from 'react';
import { Building2, Clock, Coins, Cpu, Layers, Sparkles, Users } from 'lucide-react';
import { useCompanion } from '../../../app/CompanionContext';
import { ChamferCard } from '../../../components/ChamferCard';
import { StatusBadge } from '../../../components/StatusBadge';
import { TacticalButton } from '../../../components/TacticalButton';
import {
  DEFAULT_BASE_LAYOUT_CONFIG,
  getDefaultFactoryProducts,
  optimizeDualShiftBase,
  PRESET_ROOM_COUNTS,
} from '../../../core/base/baseOptimizer';
import type {
  BaseLayoutConfig,
  BaseLayoutPreset,
  FactoryProduct,
  PromotionMode,
  ShiftPlan,
} from '../../../core/base/types';
import { ALL_OPERATORS } from '../../../core/operators/catalog';
import { RoomAssignmentCard } from './RoomAssignmentCard';

const PRESETS: BaseLayoutPreset[] = ['2-4-3', '2-5-2', '1-5-3'];

const PRODUCT_OPTIONS: Array<{ value: FactoryProduct; label: string }> = [
  { value: 'GOLD', label: 'Pure Gold' },
  { value: 'EXP', label: 'EXP' },
  { value: 'ORIGINIUM', label: 'Originium' },
];

const PROMOTION_MODES: Array<{ value: PromotionMode; label: string; hint: string }> = [
  {
    value: 'strict-roster',
    label: 'Strict Roster (Owned + E2)',
    hint: 'Uses owned operators and enforces E2 status from your Roster.',
  },
  {
    value: 'assume-all-e2',
    label: 'Owned (Assume E2)',
    hint: 'Uses owned operators assuming all have E2 base skills unlocked.',
  },
  {
    value: 'catalog-preview',
    label: 'Catalog Preview',
    hint: 'Simulates optimal teams across all 421 operators at E2.',
  },
];

function sanitizeBaseConfig(raw: unknown): BaseLayoutConfig {
  if (!raw || typeof raw !== 'object') {
    return DEFAULT_BASE_LAYOUT_CONFIG;
  }
  const obj = raw as Partial<BaseLayoutConfig>;
  const preset: BaseLayoutPreset =
    obj.preset && obj.preset in PRESET_ROOM_COUNTS ? obj.preset : DEFAULT_BASE_LAYOUT_CONFIG.preset;
  const expectedFactories = PRESET_ROOM_COUNTS[preset].manufacture;
  const defaults = getDefaultFactoryProducts(preset);
  const factoryProducts = Array.from({ length: expectedFactories }, (_, i) => {
    const val = Array.isArray(obj.factoryProducts) ? obj.factoryProducts[i] : undefined;
    return val === 'GOLD' || val === 'EXP' || val === 'ORIGINIUM' ? val : defaults[i];
  });
  const promotionMode: PromotionMode =
    obj.promotionMode === 'strict-roster' ||
    obj.promotionMode === 'assume-all-e2' ||
    obj.promotionMode === 'catalog-preview'
      ? obj.promotionMode
      : DEFAULT_BASE_LAYOUT_CONFIG.promotionMode;

  return {
    preset,
    factoryProducts,
    includeRightSideRooms:
      typeof obj.includeRightSideRooms === 'boolean'
        ? obj.includeRightSideRooms
        : DEFAULT_BASE_LAYOUT_CONFIG.includeRightSideRooms,
    promotionMode,
  };
}

function ShiftColumn({
  shift,
  operatorMap,
  ownedSet,
  e2Set,
  onSetOwned,
  onToggleE2,
}: {
  shift: ShiftPlan;
  operatorMap: ReadonlyMap<string, (typeof ALL_OPERATORS)[number]>;
  ownedSet: ReadonlySet<string>;
  e2Set: ReadonlySet<string>;
  onSetOwned: (operatorId: string, owned: boolean) => void;
  onToggleE2: (operatorId: string) => void;
}) {
  return (
    <ChamferCard
      title={shift.shiftName}
      subtitle={`${shift.assignedOperatorIds.length} operators assigned · 12h cycle`}
      accent={shift.shiftName === 'Shift A' ? 'cyan' : 'amber'}
      rightSlot={
        <div className="flex flex-wrap items-center gap-1.5">
          <StatusBadge label={`TP +${shift.totals.avgTradingBonus}%`} tone="amber" />
          <StatusBadge label={`FAC +${shift.totals.avgFactoryBonus}%`} tone="cyan" />
        </div>
      }
    >
      <div className="space-y-2.5">
        {shift.rooms.map((room) => (
          <RoomAssignmentCard
            key={`${shift.shiftName}-${room.roomId}`}
            room={room}
            operatorMap={operatorMap}
            ownedSet={ownedSet}
            e2Set={e2Set}
            onSetOwned={onSetOwned}
            onToggleE2={onToggleE2}
          />
        ))}
      </div>
    </ChamferCard>
  );
}

export function BaseOptimizerPage() {
  const { state, ownedSet, e2Set, setOwned, toggleE2, updateModeSettings } = useCompanion();
  const [mobileShiftTab, setMobileShiftTab] = useState<'A' | 'B'>('A');

  const config = useMemo(
    () => sanitizeBaseConfig(state.modeSettings.baseOptimizer),
    [state.modeSettings.baseOptimizer],
  );

  const operatorMap = useMemo(
    () => new Map(ALL_OPERATORS.map((op) => [op.id, op])),
    [],
  );

  const result = useMemo(
    () => optimizeDualShiftBase(config, ALL_OPERATORS, ownedSet, e2Set),
    [config, ownedSet, e2Set],
  );

  const updateConfig = (patch: Partial<BaseLayoutConfig>) => {
    updateModeSettings('baseOptimizer', {
      ...config,
      ...patch,
    });
  };

  const handlePresetChange = (preset: BaseLayoutPreset) => {
    updateConfig({
      preset,
      factoryProducts: getDefaultFactoryProducts(preset),
    });
  };

  const handleFactoryProductChange = (index: number, product: FactoryProduct) => {
    const next = [...config.factoryProducts];
    next[index] = product;
    updateConfig({ factoryProducts: next });
  };

  return (
    <div className="space-y-6">
      {/* Configuration Header */}
      <ChamferCard
        title="Rhodes Island Base Optimizer"
        rightSlot={
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge label={`${result.eligibleOperatorCount} Eligible Ops`} tone="cyan" />
            <StatusBadge label={`${result.computeTimeMs} ms`} tone="slate" />
          </div>
        }
      >
        <div className="grid gap-5 lg:grid-cols-3">
          {/* Layout Presets & Right-Side Toggle */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-slate-300">
              <Building2 className="h-3.5 w-3.5 text-[#7CC4E4]" />
              Base Layout Preset
            </div>
            <div className="flex flex-wrap gap-2">
              {PRESETS.map((preset) => (
                <TacticalButton
                  key={preset}
                  variant={config.preset === preset ? 'primary' : 'secondary'}
                  onClick={() => handlePresetChange(preset)}
                >
                  {preset}
                </TacticalButton>
              ))}
            </div>
            <label className="flex cursor-pointer items-center gap-2.5 pt-1 text-xs text-slate-300">
              <input
                type="checkbox"
                checked={config.includeRightSideRooms}
                onChange={(e) => updateConfig({ includeRightSideRooms: e.target.checked })}
                className="h-4 w-4 accent-[#2B7A9E]"
              />
              <span>Include Office (HR) &amp; Reception Room</span>
            </label>
          </div>

          {/* Factory Production Selectors */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-slate-300">
              <Layers className="h-3.5 w-3.5 text-[#7CC4E4]" />
              Factory Production ({config.factoryProducts.length} Rooms)
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {config.factoryProducts.map((product, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between gap-2 border border-white/10 bg-[#14171D] px-2.5 py-1.5"
                >
                  <span className="font-mono text-[11px] font-bold text-slate-300">
                    FAC {idx + 1}
                  </span>
                  <select
                    aria-label={`Factory ${idx + 1} product`}
                    value={product}
                    onChange={(e) =>
                      handleFactoryProductChange(idx, e.target.value as FactoryProduct)
                    }
                    className="border border-white/15 bg-[#23262E] px-2 py-1 font-mono text-xs text-[#ECEEF2] focus:border-[#7CC4E4] focus:outline-none"
                  >
                    {PRODUCT_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          </div>

          {/* Promotion Mode */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-slate-300">
              <Users className="h-3.5 w-3.5 text-[#7CC4E4]" />
              Roster & Promotion Mode
            </div>
            <div className="space-y-1.5">
              {PROMOTION_MODES.map((mode) => (
                <button
                  key={mode.value}
                  type="button"
                  onClick={() => updateConfig({ promotionMode: mode.value })}
                  className={`flex w-full cursor-pointer flex-col items-start border px-3 py-2 text-left transition-colors ${
                    config.promotionMode === mode.value
                      ? 'border-[#49A4CC] bg-[#2B7A9E]/25 text-[#ECEEF2]'
                      : 'border-white/10 bg-[#14171D] text-slate-300 hover:border-white/25'
                  }`}
                >
                  <span className="font-display text-xs font-bold uppercase tracking-wider">
                    {mode.label}
                  </span>
                  <span className="text-[11px] text-slate-400">{mode.hint}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </ChamferCard>

      {/* 24h Combined Summary */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="flex items-center justify-between border border-[#CF9634]/35 bg-[#1A1C21]/90 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <Coins className="h-5 w-5 text-[#F2D18A]" />
            <div>
              <div className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                Est. 24h LMD Yield
              </div>
              <div className="font-display text-xl font-extrabold text-[#F2D18A]">
                {result.dailyTotals.lmdPerDay.toLocaleString()} LMD/day
              </div>
            </div>
          </div>
          <StatusBadge label="Trading" tone="amber" />
        </div>

        <div className="flex items-center justify-between border border-[#49A4CC]/35 bg-[#1A1C21]/90 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <Sparkles className="h-5 w-5 text-[#BEE3F5]" />
            <div>
              <div className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                Est. 24h EXP Yield
              </div>
              <div className="font-display text-xl font-extrabold text-[#BEE3F5]">
                {result.dailyTotals.expPerDay.toLocaleString()} EXP/day
              </div>
            </div>
          </div>
          <StatusBadge label="Factory EXP" tone="cyan" />
        </div>

        <div className="flex items-center justify-between border border-white/15 bg-[#1A1C21]/90 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <Cpu className="h-5 w-5 text-slate-300" />
            <div>
              <div className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                Est. 24h Pure Gold
              </div>
              <div className="font-display text-xl font-extrabold text-[#ECEEF2]">
                {result.dailyTotals.goldPerDay.toLocaleString()} Gold/day
              </div>
            </div>
          </div>
          <StatusBadge label="Factory Gold" tone="slate" />
        </div>
      </div>

      {/* Mobile Shift Tabs */}
      <div className="flex gap-2 lg:hidden">
        <TacticalButton
          variant={mobileShiftTab === 'A' ? 'primary' : 'secondary'}
          className="flex-1"
          onClick={() => setMobileShiftTab('A')}
        >
          <Clock className="h-3.5 w-3.5" />
          Shift A ({result.shiftA.assignedOperatorIds.length})
        </TacticalButton>
        <TacticalButton
          variant={mobileShiftTab === 'B' ? 'primary' : 'secondary'}
          className="flex-1"
          onClick={() => setMobileShiftTab('B')}
        >
          <Clock className="h-3.5 w-3.5" />
          Shift B ({result.shiftB.assignedOperatorIds.length})
        </TacticalButton>
      </div>

      {/* Shift A + Shift B Side-by-Side (Desktop) / Tabbed (Mobile) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className={mobileShiftTab === 'A' ? 'block' : 'hidden lg:block'}>
          <ShiftColumn
            shift={result.shiftA}
            operatorMap={operatorMap}
            ownedSet={ownedSet}
            e2Set={e2Set}
            onSetOwned={setOwned}
            onToggleE2={toggleE2}
          />
        </div>
        <div className={mobileShiftTab === 'B' ? 'block' : 'hidden lg:block'}>
          <ShiftColumn
            shift={result.shiftB}
            operatorMap={operatorMap}
            ownedSet={ownedSet}
            e2Set={e2Set}
            onSetOwned={setOwned}
            onToggleE2={toggleE2}
          />
        </div>
      </div>
    </div>
  );
}
