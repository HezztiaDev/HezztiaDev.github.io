import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CompanionProvider } from '../../../app/CompanionContext';
import { IntegratedStrategiesPage } from './IntegratedStrategiesPage';

describe('IntegratedStrategiesPage', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('supports IS#2-IS#7, voucher presets, squad randomization, and opening trio', async () => {
    const user = userEvent.setup();
    render(
      <CompanionProvider>
        <IntegratedStrategiesPage />
      </CompanionProvider>,
    );

    expect(screen.getByRole('button', { name: 'IS#6 Sui' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'IS#7 Bolívar' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'IS#6 Sui' }));
    expect(screen.getByText("Sui's Garden of Grotesqueries")).toBeInTheDocument();
    expect(screen.queryByText(/GARDEN OF GROTESQUERIES \/\/ SUI REMNANT/i)).not.toBeInTheDocument();
    expect(screen.getByTestId('is-theme-atmosphere')).toBeInTheDocument();

    // Step 1: All squads are shown; step tabs allow jumping directly between menus
    expect(screen.getByRole('heading', { name: 'Tactical Squad' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Opening Recruitment Decision' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Voucher Picker' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '3. Mid-Run Tools' }));
    expect(screen.getByRole('heading', { name: 'Voucher Picker' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '1. Tactical Squad' }));
    expect(screen.getByRole('heading', { name: 'Tactical Squad' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Randomize Squad/i }));
    expect(screen.getAllByTestId('active-is-squad')).toHaveLength(1);
    await user.click(screen.getByRole('button', { name: /Next: Opening Vouchers/i }));

    // Step 2: Opening Recruitment Decision
    expect(screen.getByRole('heading', { name: 'Opening Recruitment Decision' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Tactical Squad' })).not.toBeInTheDocument();

    const poolSelect = screen.getByLabelText('IS Operator Pool') as HTMLSelectElement;
    expect(Array.from(poolSelect.options).map((o) => o.value)).toContain('only-e2');

    const presetSelect = screen.getByLabelText('Voucher Preset') as HTMLSelectElement;
    expect(presetSelect.options).toHaveLength(6);
    await user.selectOptions(presetSelect, 'indestructible');
    const voucher1Group = screen.getByRole('group', { name: 'Voucher 1 class' });
    expect(within(voucher1Group).getByRole('button', { name: 'Defender' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    await user.click(screen.getByRole('button', { name: /^Roll$/i }));

    expect(screen.getByText(/^HOPE:\s*\d+\s*\/\s*\d+$/i)).toBeInTheDocument();
    expect(screen.queryByText(/HOPE SPENT:/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/REMAINING:/i)).not.toBeInTheDocument();

    // Confirm Choice on Opening Recruitment Decision adds the starting trio and advances to Step 3 (Mid-Run Tools)
    await user.click(screen.getByRole('button', { name: /Confirm Choice/i }));
    expect(screen.getByRole('heading', { name: 'Voucher Picker' })).toBeInTheDocument();
    expect(screen.getByTestId('rarity-probability-bar')).toBeInTheDocument();
    expect(screen.getByText('3 RECRUITED')).toBeInTheDocument();
  });

  it('supports mid-run checkboxes, NO E2 / NOT OBTAINED reroll, recruited list, upgrade toggle, and New Run clear', async () => {
    const user = userEvent.setup();
    render(
      <CompanionProvider>
        <IntegratedStrategiesPage />
      </CompanionProvider>,
    );

    // Advance through Step 1 -> Step 2 -> Step 3
    await user.click(screen.getByRole('button', { name: /Randomize Squad/i }));
    await user.click(screen.getByRole('button', { name: /Next: Opening Vouchers/i }));
    await user.click(screen.getByRole('button', { name: /Skip to Mid-Run/i }));

    const allowNonE2 = screen.getByLabelText('Allow Non-E2') as HTMLInputElement;
    const allowNotObtained = screen.getByLabelText('Allow Not Obtained') as HTMLInputElement;
    expect(allowNonE2.checked).toBe(true);
    expect(allowNotObtained.checked).toBe(false);

    // Select class via icon button and Hope via 0..12+ buttons (Medic avoids colliding with Amiya/Exusiai below)
    // Toggle star rarity lock: hides Available Hope and picks that rarity; deselecting restores Available Hope
    expect(screen.getByText('Available Hope')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '6★' }));
    expect(screen.getByRole('button', { name: '6★' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.queryByText('Available Hope')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '6★' }));
    expect(screen.getByRole('button', { name: '6★' })).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByText('Available Hope')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Medic' }));
    expect(screen.getByRole('button', { name: 'Medic' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: '0' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '12+' }));
    expect(screen.getByRole('button', { name: '12+' })).toHaveAttribute('aria-pressed', 'true');

    await user.click(screen.getByRole('button', { name: /Pick Operator/i }));
    expect(screen.getByText('NEW RECRUIT')).toBeInTheDocument();

    // Mark as Not Obtained -> triggers immediate re-roll and keeps a pick displayed
    await user.click(screen.getByRole('button', { name: /NOT OBTAINED/i }));
    expect(screen.getByText('NEW RECRUIT')).toBeInTheDocument();

    // Confirm Choice on Mid-Run Voucher Picker adds the operator to Recruited Operators
    await user.click(screen.getByRole('button', { name: /^Confirm Choice$/i }));
    expect(screen.getByText('1 RECRUITED')).toBeInTheDocument();

    // Open floating operator search modal, search, select multiple operators, and add them
    await user.click(screen.getByRole('button', { name: /Search operators to add/i }));
    const recruitDialog = screen.getByRole('dialog', { name: 'Add operators to recruited list' });
    const searchInput = screen.getByLabelText('Search operator by name');
    await user.type(searchInput, 'Amiya');
    await user.click(screen.getByRole('button', { name: /Amiya 5★ Caster/i }));
    await user.clear(searchInput);
    await user.type(searchInput, 'Exusiai');
    // Selected operator (Amiya) remains visible and appears first even while searching for Exusiai
    const operatorButtons = within(recruitDialog).getAllByRole('button', {
      name: /★/i,
    });
    expect(operatorButtons[0]).toHaveAccessibleName(/Amiya 5★ Caster/i);
    expect(within(recruitDialog).getByRole('button', { name: /Exusiai 6★ Sniper/i })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Exusiai 6★ Sniper/i }));
    await user.click(screen.getByRole('button', { name: /Add Selected/i }));
    expect(screen.getByText('3 RECRUITED')).toBeInTheDocument();

    // Toggle Upgraded status in the recruited list (Amiya & Exusiai are 4★+, so at least one button exists even if the random pick was 3★)
    const upgradeButtons = screen.getAllByRole('button', { name: /Not Upgraded/i });
    await user.click(upgradeButtons[0]);
    expect(screen.getByRole('button', { name: /^Upgraded$/i })).toBeInTheDocument();

    // New Run prompts "Did you win? [YES] [NO] [DELETE]"; choosing DELETE discards and returns to Step 1
    await user.click(screen.getByRole('button', { name: /New Run/i }));
    expect(screen.getByText('Did you win?')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^DELETE$/i }));
    expect(screen.getByRole('heading', { name: 'Tactical Squad' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Run History$/i })).toBeInTheDocument();
  });

  it('rolls 1-X decision dice in Mid-Run Tools', async () => {
    const user = userEvent.setup();
    render(
      <CompanionProvider>
        <IntegratedStrategiesPage />
      </CompanionProvider>,
    );

    await user.click(screen.getByRole('button', { name: /Randomize Squad/i }));
    await user.click(screen.getByRole('button', { name: /Next: Opening Vouchers/i }));
    await user.click(screen.getByRole('button', { name: /Skip to Mid-Run/i }));

    for (const max of [2, 3, 4, 5, 6]) {
      expect(screen.getByRole('button', { name: `Roll 1 to ${max}` })).toBeInTheDocument();
    }

    await user.click(screen.getByRole('button', { name: 'Roll 1 to 4' }));
    const resultEl = screen.getByTestId('decision-roll-result');
    expect(screen.queryByText(/RESULT \/\/ 1–4/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/\(1–X\)/i)).not.toBeInTheDocument();
    const rolledValue = Number(resultEl.textContent?.match(/\d+/)?.[0]);
    expect(rolledValue).toBeGreaterThanOrEqual(1);
    expect(rolledValue).toBeLessThanOrEqual(4);
  });

  it('persists recruited operators and upgraded state across page reloads via localStorage', async () => {
    const user = userEvent.setup();
    const { unmount } = render(
      <CompanionProvider>
        <IntegratedStrategiesPage />
      </CompanionProvider>,
    );

    await user.click(screen.getByRole('button', { name: /Randomize Squad/i }));
    await user.click(screen.getByRole('button', { name: /Next: Opening Vouchers/i }));
    await user.click(screen.getByRole('button', { name: /Skip to Mid-Run/i }));

    await user.click(screen.getByRole('button', { name: /Search operators to add/i }));
    const searchInput = screen.getByLabelText('Search operator by name');
    await user.type(searchInput, 'Amiya');
    await user.click(screen.getByRole('button', { name: /Amiya 5★ Caster/i }));
    await user.click(screen.getByRole('button', { name: /Add Selected/i }));
    await user.click(screen.getByRole('button', { name: /Not Upgraded/i }));
    expect(screen.getByText('1 RECRUITED')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Upgraded$/i })).toBeInTheDocument();

    // Simulate page reload by unmounting and mounting a fresh CompanionProvider
    unmount();
    render(
      <CompanionProvider>
        <IntegratedStrategiesPage />
      </CompanionProvider>,
    );

    expect(screen.getByRole('heading', { name: 'Voucher Picker' })).toBeInTheDocument();
    expect(screen.getByText('1 RECRUITED')).toBeInTheDocument();
    expect(screen.getByText('Amiya')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Upgraded$/i })).toBeInTheDocument();
  });

  it('records previous runs on YES/NO, discards on DELETE, supports null dates, and deletes history with confirmation', async () => {
    const user = userEvent.setup();
    render(
      <CompanionProvider>
        <IntegratedStrategiesPage />
      </CompanionProvider>,
    );

    // Run 1: Select squad, roll & confirm opening trio (3 starters), upgrade one, end with Ending 2 + YES (WIN)
    await user.click(screen.getByRole('button', { name: /Randomize Squad/i }));
    await user.click(screen.getByRole('button', { name: /Next: Opening Vouchers/i }));
    await user.click(screen.getByRole('button', { name: /^Roll$/i }));
    await user.click(screen.getByRole('button', { name: /Confirm Choice/i }));

    await user.click(screen.getByRole('button', { name: /New Run/i }));
    expect(screen.getByText('Did you win?')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^YES$/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^NO$/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^DELETE$/i })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Ending 2 (Twin Crowns)' }));
    await user.click(screen.getByRole('button', { name: /^YES$/i }));

    expect(screen.getByRole('heading', { name: 'Tactical Squad' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Run History \(1\)/i })).toBeInTheDocument();

    // Run 2: End with NO (LOSS)
    await user.click(screen.getByRole('button', { name: /Randomize Squad/i }));
    await user.click(screen.getByRole('button', { name: /Next: Opening Vouchers/i }));
    await user.click(screen.getByRole('button', { name: /Skip to Mid-Run/i }));
    await user.click(screen.getByRole('button', { name: /Search operators to add/i }));
    await user.type(screen.getByLabelText('Search operator by name'), 'Exusiai');
    await user.click(screen.getByRole('button', { name: /Exusiai 6★ Sniper/i }));
    await user.click(screen.getByRole('button', { name: /Add Selected/i }));

    await user.click(screen.getByRole('button', { name: /New Run/i }));
    await user.click(screen.getByRole('button', { name: /^NO$/i }));
    expect(screen.getByRole('button', { name: /Run History \(2\)/i })).toBeInTheDocument();

    // Open Run History and verify both runs, ending badge, and STARTER badges are listed
    await user.click(screen.getByRole('button', { name: /Run History \(2\)/i }));
    const historyDialog = screen.getByRole('dialog', { name: 'IS Run History' });
    expect(within(historyDialog).getByText('WIN')).toBeInTheDocument();
    expect(within(historyDialog).getByText('LOSS')).toBeInTheDocument();
    expect(within(historyDialog).getByText('Ending 2 (Twin Crowns)')).toBeInTheDocument();
    expect(within(historyDialog).getAllByText('STARTER')).toHaveLength(3);
    expect(within(historyDialog).getByText('Exusiai')).toBeInTheDocument();

    // Delete requires confirmation: Cancel keeps both, Confirm Delete removes one
    const deleteButtons = within(historyDialog).getAllByRole('button', { name: /Delete run/i });
    await user.click(deleteButtons[0]);
    expect(within(historyDialog).getByText('Delete record?')).toBeInTheDocument();
    await user.click(within(historyDialog).getByRole('button', { name: /^Cancel$/i }));
    expect(within(historyDialog).queryByText('Delete record?')).not.toBeInTheDocument();

    await user.click(within(historyDialog).getAllByRole('button', { name: /Delete run/i })[0]);
    await user.click(within(historyDialog).getByRole('button', { name: /^Confirm Delete$/i }));
    expect(within(historyDialog).getByText('Run History (1)')).toBeInTheDocument();
  });

  it('supports null startedAt and endedAt in Run History', async () => {
    window.localStorage.setItem(
      'ak_companion_state_v1',
      JSON.stringify({
        version: 1,
        modeSettings: {
          'integrated-strategies': {
            themeId: 'is5',
            runHistory: [
              {
                id: 'legacy-null-run',
                themeId: 'is5',
                squadId: null,
                recruited: [{ operatorId: 'char_002_amiya', upgraded: true }],
                startedAt: null,
                endedAt: null,
                outcome: 'win',
              },
            ],
          },
        },
      }),
    );

    const user = userEvent.setup();
    render(
      <CompanionProvider>
        <IntegratedStrategiesPage />
      </CompanionProvider>,
    );

    await user.click(screen.getByRole('button', { name: /Run History \(1\)/i }));
    const historyDialog = screen.getByRole('dialog', { name: 'IS Run History' });
    expect(within(historyDialog).getByText('Amiya')).toBeInTheDocument();
    expect(within(historyDialog).getAllByText('Unknown')).toHaveLength(2);
  });
});
