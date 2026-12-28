import { lazy } from 'react';
import type { GameModeModule } from './types';

export const GAME_MODES: GameModeModule[] = [
  {
    id: 'random-squad',
    name: 'Random Squad Builder',
    shortName: 'Squad RNG',
    description: 'Generate randomized 12-operator squads with class balance, faction, or banner constraints.',
    category: 'Tactical Operations',
    status: 'active',
    route: '/modes/random-squad',
    Component: lazy(() =>
      import('../../features/modes/random-squad/RandomSquadPage').then((m) => ({
        default: m.RandomSquadPage,
      })),
    ),
  },
  {
    id: 'integrated-strategies',
    name: 'Integrated Strategies',
    shortName: 'IS#2–IS#7',
    description: 'Multi-theme Tactical Squad randomizer and Hope-aware opening recruitment assistant.',
    category: 'Roguelike Expedition',
    status: 'active',
    route: '/modes/integrated-strategies',
    Component: lazy(() =>
      import('../../features/modes/integrated-strategies/IntegratedStrategiesPage').then((m) => ({
        default: m.IntegratedStrategiesPage,
      })),
    ),
  },
  {
    id: 'recruitment-selector',
    name: 'Recruitment Selector',
    shortName: 'Recruit',
    description: 'Select up to 5 recruitment tags to preview matching operators, guaranteed 4★+ combos, and 1★ Robot combinations.',
    category: 'HR & Recruitment',
    status: 'active',
    route: '/modes/recruitment-selector',
    Component: lazy(() =>
      import('../../features/modes/recruitment-selector/RecruitmentSelectorPage').then((m) => ({
        default: m.RecruitmentSelectorPage,
      })),
    ),
  },
  {
    id: 'base-optimizer',
    name: 'Base Optimizer',
    shortName: 'RIIC Base',
    description: 'Dual-shift (24h) Rhodes Island base planner with roster E2 awareness and meta room synergies.',
    category: 'Base & Economy',
    status: 'active',
    route: '/modes/base-optimizer',
    Component: lazy(() =>
      import('../../features/modes/base-optimizer/BaseOptimizerPage').then((m) => ({
        default: m.BaseOptimizerPage,
      })),
    ),
  },
  {
    id: 'reclamation-algorithm',
    name: 'Reclamation Algorithm',
    shortName: 'Reclamation',
    description: 'Expedition stamina planner, base construct checklist, and survival squad generator.',
    category: 'Base & Survival',
    status: 'coming-soon',
    route: '/modes/reclamation-algorithm',
  },
  {
    id: 'stronghold-protocol',
    name: 'Stronghold Protocol',
    shortName: 'Stronghold',
    description: 'Wave draft strategy helper, trait synergy randomizer, and operator pool advisor.',
    category: 'Auto-Defense',
    status: 'coming-soon',
    route: '/modes/stronghold-protocol',
  },
];

export function getModeById(id: string): GameModeModule | undefined {
  return GAME_MODES.find((mode) => mode.id === id);
}

export function getActiveModes(): GameModeModule[] {
  return GAME_MODES.filter((mode) => mode.status === 'active');
}
