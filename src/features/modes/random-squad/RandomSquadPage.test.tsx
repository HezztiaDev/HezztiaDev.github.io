import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CompanionProvider } from '../../../app/CompanionContext';
import { STORAGE_KEY } from '../../../core/storage/companionStorage';
import { RandomSquadPage } from './RandomSquadPage';

describe('RandomSquadPage', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('generates a squad, locks a slot, and preserves it on re-roll', async () => {
    const user = userEvent.setup();
    render(
      <CompanionProvider>
        <RandomSquadPage />
      </CompanionProvider>,
    );

    await user.click(screen.getByRole('button', { name: /Generate Squad/i }));

    const lockButtons = screen.getAllByRole('button', { name: /^Lock /i });
    expect(lockButtons).toHaveLength(12);

    const firstOperatorLabel = lockButtons[0].getAttribute('aria-label')!.replace('Lock ', '');
    await user.click(lockButtons[0]);

    expect(screen.getByRole('button', { name: `Unlock ${firstOperatorLabel}` })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Re-roll Unlocked/i }));
    expect(screen.getByRole('button', { name: `Unlock ${firstOperatorLabel}` })).toBeInTheDocument();
  });

  it('allows marking owned operators as unowned + reroll (red X) and unowned as owned (green check)', async () => {
    const user = userEvent.setup();
    render(
      <CompanionProvider>
        <RandomSquadPage />
      </CompanionProvider>,
    );

    // All operators start owned; generate a squad and mark one unowned via the red X
    await user.click(screen.getByRole('button', { name: /Generate Squad/i }));
    const initialOwnedCount = JSON.parse(window.localStorage.getItem(STORAGE_KEY)!).roster.ownedIds.length;

    const redXBtns = screen.getAllByRole('button', { name: /unowned & re-roll$/i });
    expect(redXBtns).toHaveLength(12);
    const removedName = redXBtns[0]
      .getAttribute('aria-label')!
      .replace('Mark ', '')
      .replace(' unowned & re-roll', '');

    await user.click(redXBtns[0]);
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY)!).roster.ownedIds).toHaveLength(
      initialOwnedCount - 1,
    );

    // Switch to Unowned Only, generate, and mark that operator as owned again via green checkmark
    await user.selectOptions(screen.getByLabelText('Operator Pool'), 'unowned-only');
    await user.click(screen.getByRole('button', { name: /Generate Squad/i }));

    const greenCheck = screen.getByRole('button', { name: `Mark ${removedName} as owned` });
    await user.click(greenCheck);
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY)!).roster.ownedIds).toHaveLength(
      initialOwnedCount,
    );
  });

  it('toggles E2 on a 4-star+ slot and filters squad generation by E2', async () => {
    const user = userEvent.setup();
    render(
      <CompanionProvider>
        <RandomSquadPage />
      </CompanionProvider>,
    );

    await user.click(screen.getByRole('button', { name: /Generate Squad/i }));
    const e2Btns = screen.getAllByRole('button', { name: / E2$/i });
    expect(e2Btns.length).toBeGreaterThan(0);

    const initialE2Count = JSON.parse(window.localStorage.getItem(STORAGE_KEY)!).roster.e2Ids.length;
    await user.click(e2Btns[0]);
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY)!).roster.e2Ids).toHaveLength(
      initialE2Count - 1,
    );

    await user.selectOptions(screen.getByLabelText('Filter by E2 status'), 'not-e2');
    await user.click(screen.getByRole('button', { name: /Generate Squad/i }));
    const notE2Buttons = screen.getAllByRole('button', { name: / E2$/i });
    expect(notE2Buttons).toHaveLength(1);

    await user.click(notE2Buttons[0]);
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY)!).roster.e2Ids).toHaveLength(
      initialE2Count,
    );

    await user.selectOptions(screen.getByLabelText('Filter by E2 status'), 'e2');
    await user.click(screen.getByRole('button', { name: /Generate Squad/i }));
    const e2OnlyButtons = screen.getAllByRole('button', { name: / E2$/i });
    expect(e2OnlyButtons.length).toBeGreaterThan(0);

    // Disabling E2 while "E2 Only" is active triggers a re-roll on that slot
    await user.click(e2OnlyButtons[0]);
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY)!).roster.e2Ids).toHaveLength(
      initialE2Count - 1,
    );
  });

  it('opens operator detail modal when clicking an operator portrait', async () => {
    const user = userEvent.setup();
    render(
      <CompanionProvider>
        <RandomSquadPage />
      </CompanionProvider>,
    );

    await user.click(screen.getByRole('button', { name: /Generate Squad/i }));
    const inspectButtons = screen.getAllByRole('button', { name: /^Inspect /i });
    expect(inspectButtons).toHaveLength(12);

    await user.click(inspectButtons[0]);
    const dialog = screen.getByRole('dialog');
    expect(dialog).toBeInTheDocument();
    expect(within(dialog).getByText('MAX HP')).toBeInTheDocument();

    await user.click(dialog);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
