import { useState, type ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import { Compass, Globe, Layers, Menu, Settings, Users, X } from 'lucide-react';
import { GAME_MODES } from '../core/modes/registry';
import { BackgroundLayer } from '../components/BackgroundLayer';

interface AppShellProps {
  children: ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  const activeModes = GAME_MODES.filter((m) => m.status === 'active');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="relative flex min-h-[100dvh] flex-col text-slate-100">
      <BackgroundLayer />

      {/* Desktop Horizontal Topbar */}
      <header className="sticky top-0 z-30 hidden border-b border-white/12 bg-[#151619]/92 backdrop-blur-md lg:block">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-6 px-6">
          <div className="flex items-center gap-6">
            <NavLink to="/" className="flex items-center gap-3">
              <img
                src={`${import.meta.env.BASE_URL}assets/logo_rhodes.png`}
                alt="Rhodes Island"
                className="h-9 w-9 shrink-0 object-contain"
              />
              <div className="flex flex-col leading-none">
                <span className="font-display text-lg font-extrabold uppercase tracking-wider text-white">
                  Arknights
                </span>
                <span className="font-display text-[10px] font-normal uppercase tracking-widest text-white">
                  Chooser
                </span>
              </div>
            </NavLink>

            <nav className="flex items-center gap-1" aria-label="Main navigation">
              {activeModes.map((mode) => (
                <NavLink
                  key={mode.id}
                  to={mode.route}
                  className={({ isActive }) =>
                    `flex h-10 items-center gap-2 border-b-2 px-4 font-display text-sm font-bold uppercase tracking-[0.07em] transition-colors ${
                      isActive
                        ? 'border-[#49A4CC] bg-[#252830] text-[#ECEEF2]'
                        : 'border-transparent text-slate-300 hover:bg-white/5 hover:text-white'
                    }`
                  }
                >
                  <Layers className="h-4 w-4" />
                  <span>{mode.name}</span>
                </NavLink>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <NavLink
              to="/"
              end
              aria-label="Hub"
              title="Hub"
              className={({ isActive }) =>
                `flex h-9 w-9 items-center justify-center border transition-colors ${
                  isActive
                    ? 'border-[#49A4CC]/60 bg-[#2B7A9E] text-white'
                    : 'border-white/12 bg-[#1D1F24] text-slate-300 hover:border-white/35 hover:text-white'
                }`
              }
            >
              <Compass className="h-4 w-4" />
            </NavLink>
            <NavLink
              to="/roster"
              aria-label="Operator Roster"
              title="Operator Roster"
              className={({ isActive }) =>
                `flex h-9 w-9 items-center justify-center border transition-colors ${
                  isActive
                    ? 'border-[#49A4CC]/60 bg-[#2B7A9E] text-white'
                    : 'border-white/12 bg-[#1D1F24] text-slate-300 hover:border-white/35 hover:text-white'
                }`
              }
            >
              <Users className="h-4 w-4" />
            </NavLink>
            <NavLink
              to="/recommended-sites"
              aria-label="Recommended Sites"
              title="Recommended Sites"
              className={({ isActive }) =>
                `flex h-9 w-9 items-center justify-center border transition-colors ${
                  isActive
                    ? 'border-[#49A4CC]/60 bg-[#2B7A9E] text-white'
                    : 'border-white/12 bg-[#1D1F24] text-slate-300 hover:border-white/35 hover:text-white'
                }`
              }
            >
              <Globe className="h-4 w-4" />
            </NavLink>
            <NavLink
              to="/appearance"
              aria-label="Appearance & Backup"
              title="Appearance & Backup"
              className={({ isActive }) =>
                `flex h-9 w-9 items-center justify-center border transition-colors ${
                  isActive
                    ? 'border-[#49A4CC]/60 bg-[#2B7A9E] text-white'
                    : 'border-white/12 bg-[#1D1F24] text-slate-300 hover:border-white/35 hover:text-white'
                }`
              }
            >
              <Settings className="h-4 w-4" />
            </NavLink>
          </div>
        </div>
      </header>

      {/* Mobile Top Header */}
      <header className="sticky top-0 z-30 border-b border-white/15 bg-[#141518]/95 backdrop-blur-md lg:hidden">
        <div className="flex items-center justify-between px-4 py-3">
          <NavLink
            to="/"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center gap-2.5"
          >
            <img
              src={`${import.meta.env.BASE_URL}assets/logo_rhodes.png`}
              alt="Rhodes Island"
              className="h-7 w-7 shrink-0 object-contain"
            />
            <div className="flex flex-col leading-none">
              <span className="font-display text-base font-extrabold uppercase tracking-wider text-white">
                Arknights
              </span>
              <span className="font-display text-[9px] font-normal uppercase tracking-widest text-white">
                Chooser
              </span>
            </div>
          </NavLink>

          <button
            type="button"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="flex h-9 w-9 cursor-pointer items-center justify-center border border-white/15 bg-[#1D1F24] text-slate-200 transition-colors hover:border-[#49A4CC]/60 hover:text-white"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {/* Mobile Sectioned Dropdown Menu */}
        {mobileMenuOpen && (
          <nav
            aria-label="Mobile dropdown navigation"
            className="border-t border-white/10 bg-[#151619]/98 px-4 py-3 space-y-4"
          >
            <div className="space-y-1.5">
              <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-slate-400">
                Tactical Modes
              </p>
              <div className="grid grid-cols-1 gap-1">
                {activeModes.map((mode) => (
                  <NavLink
                    key={mode.id}
                    to={mode.route}
                    onClick={() => setMobileMenuOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-2.5 border-l-2 px-3 py-2 font-display text-xs font-bold uppercase tracking-wider transition-colors ${
                        isActive
                          ? 'border-[#49A4CC] bg-[#252830] text-[#ECEEF2]'
                          : 'border-transparent text-slate-300 hover:bg-white/5 hover:text-white'
                      }`
                    }
                  >
                    <Layers className="h-4 w-4 text-[#7CC4E4]" />
                    <span>{mode.name}</span>
                  </NavLink>
                ))}
              </div>
            </div>

            <div className="space-y-1.5 border-t border-white/10 pt-3">
              <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-slate-400">
                Management &amp; Tools
              </p>
              <div className="grid grid-cols-1 gap-1">
                <NavLink
                  to="/roster"
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-2.5 border-l-2 px-3 py-2 font-display text-xs font-bold uppercase tracking-wider transition-colors ${
                      isActive
                        ? 'border-[#49A4CC] bg-[#252830] text-[#ECEEF2]'
                        : 'border-transparent text-slate-300 hover:bg-white/5 hover:text-white'
                    }`
                  }
                >
                  <Users className="h-4 w-4 text-[#7CC4E4]" />
                  <span>Operator Roster</span>
                </NavLink>
                <NavLink
                  to="/recommended-sites"
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-2.5 border-l-2 px-3 py-2 font-display text-xs font-bold uppercase tracking-wider transition-colors ${
                      isActive
                        ? 'border-[#49A4CC] bg-[#252830] text-[#ECEEF2]'
                        : 'border-transparent text-slate-300 hover:bg-white/5 hover:text-white'
                    }`
                  }
                >
                  <Globe className="h-4 w-4 text-[#7CC4E4]" />
                  <span>Recommended Sites</span>
                </NavLink>
                <NavLink
                  to="/appearance"
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-2.5 border-l-2 px-3 py-2 font-display text-xs font-bold uppercase tracking-wider transition-colors ${
                      isActive
                        ? 'border-[#49A4CC] bg-[#252830] text-[#ECEEF2]'
                        : 'border-transparent text-slate-300 hover:bg-white/5 hover:text-white'
                    }`
                  }
                >
                  <Settings className="h-4 w-4 text-[#7CC4E4]" />
                  <span>Appearance &amp; Backup</span>
                </NavLink>
              </div>
            </div>
          </nav>
        )}
      </header>

      {/* Main Content (Full-width centered container) */}
      <main className="flex-1 px-4 py-5 pb-8 sm:px-6 lg:px-8 lg:py-7 lg:pb-10">
        <div className="mx-auto max-w-7xl">{children}</div>
      </main>

      {/* Disclaimer Footer */}
      <footer className="border-t border-white/10 bg-[#141518]/85 px-4 py-4 pb-[calc(4.75rem+env(safe-area-inset-bottom))] text-center backdrop-blur-sm sm:px-6 lg:px-8 lg:py-4">
        <p className="mx-auto max-w-7xl text-xs text-slate-400">
          Unofficial fan-made site not affiliated with Hypergryph or Yostar.{' '}
          <span className="text-slate-500">
            Arknights and all related characters and assets belong to their respective owners.
          </span>
        </p>
      </footer>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="fixed right-0 bottom-0 left-0 z-30 border-t border-white/12 bg-[#151619]/95 backdrop-blur-md lg:hidden"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <div
          className="grid"
          style={{ gridTemplateColumns: `repeat(${activeModes.length + 2}, minmax(0, 1fr))` }}
        >
          {activeModes.map((mode) => (
            <NavLink
              key={mode.id}
              to={mode.route}
              className={({ isActive }) =>
                `flex min-h-[56px] flex-col items-center justify-center gap-1 border-t-2 font-display text-[10px] font-bold uppercase ${
                  isActive ? 'border-[#49A4CC] bg-[#23262E] text-[#7CC4E4]' : 'border-transparent text-slate-400'
                }`
              }
            >
              <Layers className="h-4 w-4" />
              <span className="truncate px-1">{mode.shortName}</span>
            </NavLink>
          ))}
          <NavLink
            to="/roster"
            className={({ isActive }) =>
              `flex min-h-[56px] flex-col items-center justify-center gap-1 border-t-2 font-display text-[10px] font-bold uppercase ${
                isActive ? 'border-[#49A4CC] bg-[#23262E] text-[#7CC4E4]' : 'border-transparent text-slate-400'
              }`
            }
          >
            <Users className="h-4 w-4" />
            <span>Roster</span>
          </NavLink>
          <NavLink
            to="/appearance"
            aria-label="Appearance & Backup"
            className={({ isActive }) =>
              `flex min-h-[56px] flex-col items-center justify-center gap-1 border-t-2 text-[10px] ${
                isActive ? 'border-[#49A4CC] bg-[#23262E] text-[#7CC4E4]' : 'border-transparent text-slate-400'
              }`
            }
          >
            <Settings className="h-4 w-4" />
            <span className="sr-only">Settings</span>
          </NavLink>
        </div>
      </nav>
    </div>
  );
}
