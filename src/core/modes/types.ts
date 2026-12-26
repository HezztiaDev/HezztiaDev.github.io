import type { ComponentType, LazyExoticComponent } from 'react';

export type GameModeStatus = 'active' | 'coming-soon';

export interface GameModeModule {
  id: string;
  name: string;
  shortName: string;
  description: string;
  category: string;
  status: GameModeStatus;
  route: string;
  Component?: LazyExoticComponent<ComponentType>;
}
