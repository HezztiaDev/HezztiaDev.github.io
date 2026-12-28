import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { CompanionProvider } from './CompanionContext';
import { AppRoutes } from '../App';

describe('AppShell & ModeHub', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('renders Mode Hub with active and planned modes and navigates to Appearance', async () => {
    const user = userEvent.setup();
    render(
      <CompanionProvider>
        <MemoryRouter initialEntries={['/']}>
          <AppRoutes />
        </MemoryRouter>
      </CompanionProvider>,
    );

    expect(screen.getByText('PRTS Tactical Hub')).toBeInTheDocument();
    expect(screen.queryByText('ONLINE')).not.toBeInTheDocument();
    expect(
      screen.getByText(/Unofficial fan-made site not affiliated with Hypergryph or Yostar/i),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Open Operator Roster/i })).toBeInTheDocument();
    expect(screen.queryByText('Reclamation Algorithm')).not.toBeInTheDocument();
    expect(screen.getByText('Stronghold Protocol')).toBeInTheDocument();
    expect(screen.queryByText('ACTIVE')).not.toBeInTheDocument();
    expect(screen.getByText('PLANNED')).toBeInTheDocument();

    const settingsLinks = screen.getAllByRole('link', { name: 'Appearance & Backup' });
    await user.click(settingsLinks[0]);
    expect(await screen.findByText('Background Wallpaper', {}, { timeout: 3000 })).toBeInTheDocument();

    const rosterLinks = screen.getAllByRole('link', { name: /Operator Roster|Roster/i });
    await user.click(rosterLinks[0]);
    expect(
      await screen.findByText('Operator Database & Personal Roster', {}, { timeout: 3000 }),
    ).toBeInTheDocument();

    const recommendedLinks = screen.getAllByRole('link', { name: 'Recommended Sites' });
    await user.click(recommendedLinks[0]);
    expect(await screen.findByText('amiya.io', {}, { timeout: 3000 })).toBeInTheDocument();

    const menuToggle = screen.getByRole('button', { name: 'Toggle navigation menu' });
    await user.click(menuToggle);
    expect(screen.getByText('Tactical Modes')).toBeInTheDocument();
    expect(screen.getByText('Management & Tools')).toBeInTheDocument();
  });
});
