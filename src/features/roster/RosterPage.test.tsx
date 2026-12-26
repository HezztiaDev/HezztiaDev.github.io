import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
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
    const dialog = screen.getByRole('dialog');
    expect(dialog).toBeInTheDocument();
    expect(within(dialog).getByText('MAX HP')).toBeInTheDocument();
    expect(within(dialog).getByText('Class')).toBeInTheDocument();
    expect(within(dialog).getByText('Archetype')).toBeInTheDocument();
    expect(within(dialog).getByText('Marksman')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Enabled in RNG/i }));
    expect(screen.getByRole('button', { name: /Excluded from RNG/i })).toBeInTheDocument();

    // Clicking outside the modal content (on the backdrop) closes the dialog
    await user.click(dialog);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('requires confirmation before applying bulk ownership changes', async () => {
    const user = userEvent.setup();
    render(
      <CompanionProvider>
        <RosterPage />
      </CompanionProvider>,
    );

    const beforeCount = JSON.parse(window.localStorage.getItem(STORAGE_KEY)!).roster.ownedIds.length;
    await user.click(screen.getByRole('button', { name: 'UNOWNED' }));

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

  it('requires confirmation for Mark as E2 and NOT E2', async () => {
    const user = userEvent.setup();
    render(
      <CompanionProvider>
        <RosterPage />
      </CompanionProvider>,
    );

    await user.click(screen.getByRole('button', { name: 'NOT E2' }));
    await user.click(screen.getByRole('button', { name: 'Confirm' }));
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY)!).roster.e2Ids).toHaveLength(0);

    await user.click(screen.getByRole('button', { name: 'E2' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Confirm' }));
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY)!).roster.e2Ids.length).toBeGreaterThan(
      300,
    );
  });

  it('shows subclass filters only when a class is selected and keeps tags/factions collapsed by default', async () => {
    const user = userEvent.setup();
    render(
      <CompanionProvider>
        <RosterPage />
      </CompanionProvider>,
    );

    // Subclasses are hidden until a class is selected
    expect(screen.queryByRole('button', { name: /Subclasses/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Standard Bearer' })).not.toBeInTheDocument();

    // Select Vanguard class (icon button with aria-label="Vanguard")
    await user.click(screen.getByRole('button', { name: 'Vanguard' }));
    const subclassesToggle = screen.getByRole('button', { name: /Subclasses/i });
    expect(subclassesToggle).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('button', { name: 'Standard Bearer' })).not.toBeInTheDocument();

    await user.click(subclassesToggle);
    expect(subclassesToggle).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('button', { name: 'Standard Bearer' })).toBeInTheDocument();

    // Tags and Factions start collapsed
    const tagsToggle = screen.getByRole('button', { name: /Tags/i });
    const factionsToggle = screen.getByRole('button', { name: /Factions/i });
    expect(tagsToggle).toHaveAttribute('aria-expanded', 'false');
    expect(factionsToggle).toHaveAttribute('aria-expanded', 'false');

    await user.click(tagsToggle);
    expect(tagsToggle).toHaveAttribute('aria-expanded', 'true');
    await user.click(screen.getByRole('button', { name: 'DP-Recovery' }));
    await user.click(screen.getByRole('button', { name: 'Support' }));
    expect(screen.getByRole('button', { name: 'Tags (2)' })).toBeInTheDocument();

    await user.click(factionsToggle);
    expect(factionsToggle).toHaveAttribute('aria-expanded', 'true');
    await user.click(screen.getByRole('button', { name: 'Rhodes Island' }));
    expect(screen.getByRole('button', { name: 'Factions (1)' })).toBeInTheDocument();
  });
});
