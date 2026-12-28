import { lazy, Suspense } from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { CompanionProvider } from './app/CompanionContext';
import { AppShell } from './app/AppShell';
import { GAME_MODES } from './core/modes/registry';
import { ModeHubPage } from './features/hub/ModeHubPage';

const RosterPage = lazy(() =>
  import('./features/roster/RosterPage').then((m) => ({ default: m.RosterPage })),
);
const AppearanceSettingsPage = lazy(() =>
  import('./features/backgrounds/AppearanceSettingsPage').then((m) => ({
    default: m.AppearanceSettingsPage,
  })),
);
const RecommendedSitesPage = lazy(() =>
  import('./features/links/RecommendedSitesPage').then((m) => ({
    default: m.RecommendedSitesPage,
  })),
);

export function AppRoutes() {
  return (
    <AppShell>
      <Suspense
        fallback={
          <div className="border border-white/10 bg-[#1A1C21]/80 p-6 font-mono text-xs text-[#7CC4E4]">
            LOADING PRTS MODULE...
          </div>
        }
      >
        <Routes>
          <Route path="/" element={<ModeHubPage />} />
          <Route path="/roster" element={<RosterPage />} />
          <Route path="/recommended-sites" element={<RecommendedSitesPage />} />
          <Route path="/appearance" element={<AppearanceSettingsPage />} />
          {GAME_MODES.filter((m) => m.Component).map((mode) => {
            const ModeComponent = mode.Component!;
            return <Route key={mode.id} path={mode.route} element={<ModeComponent />} />;
          })}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </AppShell>
  );
}

export default function App() {
  return (
    <CompanionProvider>
      <HashRouter>
        <AppRoutes />
      </HashRouter>
    </CompanionProvider>
  );
}
