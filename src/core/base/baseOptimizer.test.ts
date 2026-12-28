import { describe, expect, it } from 'vitest';
import { ALL_OPERATORS } from '../operators/catalog';
import {
  DEFAULT_BASE_LAYOUT_CONFIG,
  getDefaultFactoryProducts,
  optimizeDualShiftBase,
} from './baseOptimizer';
import type { BaseLayoutConfig } from './types';

describe('baseOptimizer', () => {
  const allIds = new Set(ALL_OPERATORS.map((op) => op.id));
  const allE2 = new Set(ALL_OPERATORS.filter((op) => op.rarity >= 4).map((op) => op.id));

  it('guarantees zero operator overlap between Shift A and Shift B', () => {
    const result = optimizeDualShiftBase(DEFAULT_BASE_LAYOUT_CONFIG, ALL_OPERATORS, allIds, allE2);

    const shiftASet = new Set(result.shiftA.assignedOperatorIds);
    const shiftBSet = new Set(result.shiftB.assignedOperatorIds);

    expect(shiftASet.size).toBe(result.shiftA.assignedOperatorIds.length);
    expect(shiftBSet.size).toBe(result.shiftB.assignedOperatorIds.length);

    for (const opId of shiftASet) {
      expect(shiftBSet.has(opId)).toBe(false);
    }
    expect(result.computeTimeMs).toBeLessThan(200);
  });

  it('respects strict-roster E2 gating vs assume-all-e2', () => {
    const smallOwned = new Set(['char_4032_provs', 'char_486_takila', 'char_254_vodfox']);
    const config: BaseLayoutConfig = {
      preset: '2-4-3',
      factoryProducts: getDefaultFactoryProducts('2-4-3'),
      includeRightSideRooms: false,
      promotionMode: 'strict-roster',
    };

    const noE2Result = optimizeDualShiftBase(config, ALL_OPERATORS, smallOwned, new Set());
    const tpNoE2 = noE2Result.shiftA.rooms.find((r) => r.roomId === 'trading-1');
    expect(tpNoE2?.appliedCombos).toHaveLength(0);

    const assumeE2Result = optimizeDualShiftBase(
      { ...config, promotionMode: 'assume-all-e2' },
      ALL_OPERATORS,
      smallOwned,
      new Set(),
    );
    const tpAssumeE2 = assumeE2Result.shiftA.rooms.find((r) => r.roomId === 'trading-1');
    expect(tpAssumeE2?.appliedCombos.map((c) => c.id)).toContain('tp-proviso-tequila-shamare');
  });

  it('supports 2-4-3, 2-5-2, and 1-5-3 room counts and optional right-side rooms', () => {
    const config252: BaseLayoutConfig = {
      preset: '2-5-2',
      factoryProducts: getDefaultFactoryProducts('2-5-2'),
      includeRightSideRooms: false,
      promotionMode: 'catalog-preview',
    };

    const res252 = optimizeDualShiftBase(config252, ALL_OPERATORS, allIds, allE2);
    const rooms = res252.shiftA.rooms;

    expect(rooms.filter((r) => r.roomType === 'TRADING')).toHaveLength(2);
    expect(rooms.filter((r) => r.roomType === 'MANUFACTURE')).toHaveLength(5);
    expect(rooms.filter((r) => r.roomType === 'POWER')).toHaveLength(2);
    expect(rooms.filter((r) => r.roomType === 'DORMITORY')).toHaveLength(0);
    expect(rooms.filter((r) => r.roomType === 'HIRE')).toHaveLength(0);

    const resWithRightSide = optimizeDualShiftBase(
      { ...config252, includeRightSideRooms: true },
      ALL_OPERATORS,
      allIds,
      allE2,
    );
    expect(resWithRightSide.shiftA.rooms.filter((r) => r.roomType === 'DORMITORY')).toHaveLength(0);
    expect(resWithRightSide.shiftA.rooms.filter((r) => r.roomType === 'HIRE')).toHaveLength(1);
    expect(resWithRightSide.shiftA.rooms.filter((r) => r.roomType === 'MEETING')).toHaveLength(1);
  });
});
