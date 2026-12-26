import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CompanionProvider } from '../../app/CompanionContext';
import { RosterPage } from './RosterPage';
import { STORAGE_KEY } from '../../core/storage/companionStorage';

describe('RosterPage', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('searches operators, toggles owned status, and inspects details', async () => {
    const user = userEvent.setup();
    render(
      <CompanionProvider>
        <RosterPage />
      </CompanionProvider>,
    );

    const searchInput = screen.getByLabelText('Search operators');
    await user.type(searchInput, 'Exusiai');

    // All operators start owned by default; toggling Exusiai removes her from ownedIds
    await user.click(screen.getByRole('button', { name: 'Toggle Exusiai owned' }));
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY)!).roster.ownedIds).not.toContain(
      'char_103_angel',
    );

    await user.click(screen.getByRole('button', { name: 'Inspect Exusiai' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('MAX HP')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Enabled in RNG/i }));
    expect(screen.getByRole('button', { name: /Excluded from RNG/i })).toBeInTheDocument();
  });

  it('requires confirmation before applying bulk ownership changes', async () => {
    const user = userEvent.setup();
    render(
      <CompanionProvider>
        <RosterPage />
      </CompanionProvider>,
    );

    const beforeCount = JSON.parse(window.localStorage.getItem(STORAGE_KEY)!).roster.ownedIds.length;
    await user.click(screen.getByRole('button', { name: /Mark Filtered Unowned/i }));

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText(/Confirm Bulk Roster Update/i)).toBeInTheDocument();
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY)!).roster.ownedIds).toHaveLength(
      beforeCount,
    );

    await user.click(screen.getByRole('button', { name: 'Confirm' }));
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY)!).roster.ownedIds).toHaveLength(0);
  });

  it('toggles E2 status for 4-star+ operators and filters by E2 status', async () => {
    const user = userEvent.setup();
    render(
      <CompanionProvider>
        <RosterPage />
      </CompanionProvider>,
    );

    await user.type(screen.getByLabelText('Search operators'), 'Exusiai');
    // All 4-star+ operators start as E2 by default; toggling Exusiai removes her from e2Ids
    await user.click(screen.getByRole('button', { name: 'Toggle Exusiai E2' }));
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY)!).roster.e2Ids).not.toContain(
      'char_103_angel',
    );

    await user.clear(screen.getByLabelText('Search operators'));
    await user.selectOptions(screen.getByLabelText('Filter by E2 status'), 'not-e2');
    expect(screen.getByText('Exusiai')).toBeInTheDocument();

    // Re-enabling Exusiai E2 and marking her unowned automatically clears her E2 status
    await user.click(screen.getByRole('button', { name: 'Toggle Exusiai E2' }));
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY)!).roster.e2Ids).toContain(
      'char_103_angel',
    );

    await user.selectOptions(screen.getByLabelText('Filter by E2 status'), 'e2');
    await user.type(screen.getByLabelText('Search operators'), 'Exusiai');
    await user.click(screen.getByRole('button', { name: 'Toggle Exusiai owned' }));
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY)!).roster.e2Ids).not.toContain(
      'char_103_angel',
    );
  });

  it('requires confirmation for Mark All as E2 and Mark All as Non-E2', async () => {
    const user = userEvent.setup();
    render(
      <CompanionProvider>
        <RosterPage />
      </CompanionProvider>,
    );

    await user.click(screen.getByRole('button', { name: /Mark All as E2/i }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Confirm' }));
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY)!).roster.e2Ids.length).toBeGreaterThan(
      300,
    );

    await user.click(screen.getByRole('button', { name: /Mark All as Non-E2/i }));
    await user.click(screen.getByRole('button', { name: 'Confirm' }));
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY)!).roster.e2Ids).toHaveLength(0);
  });
});
