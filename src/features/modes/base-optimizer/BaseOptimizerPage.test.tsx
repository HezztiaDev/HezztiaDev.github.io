import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { CompanionProvider } from '../../../app/CompanionContext';
import { STORAGE_KEY } from '../../../core/storage/companionStorage';
import { BaseOptimizerPage } from './BaseOptimizerPage';

function renderBaseOptimizer() {
  return render(
    <CompanionProvider>
      <BaseOptimizerPage />
    </CompanionProvider>,
  );
}

describe('BaseOptimizerPage', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('renders dual-shift summary, switches layout presets, and updates factory count', async () => {
    const user = userEvent.setup();
    renderBaseOptimizer();

    expect(screen.getByText(/Rhodes Island Base Optimizer/i)).toBeInTheDocument();
    expect(screen.getByText(/Est\. 24h LMD Yield/i)).toBeInTheDocument();
    expect(screen.getByText(/Factory Production \(4 Rooms\)/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '2-5-2' }));
    expect(screen.getByText(/Factory Production \(5 Rooms\)/i)).toBeInTheDocument();

    const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '{}');
    expect(saved.modeSettings?.baseOptimizer?.preset).toBe('2-5-2');
  });

  it('toggles right-side rooms (without dormitories) and switches promotion modes', async () => {
    const user = userEvent.setup();
    renderBaseOptimizer();

    expect(screen.queryByText('Dormitory 1')).not.toBeInTheDocument();
    expect(screen.getAllByText('Office (HR)').length).toBeGreaterThan(0);

    await user.click(screen.getByLabelText(/Include Office \(HR\) & Reception Room/i));
    expect(screen.queryByText('Office (HR)')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Catalog Preview/i }));
    const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '{}');
    expect(saved.modeSettings?.baseOptimizer?.promotionMode).toBe('catalog-preview');
  });

  it('allows marking assigned operators as NOT E2 and NOT OWNED directly from room cards', async () => {
    const user = userEvent.setup();
    renderBaseOptimizer();

    const notE2Btn = screen.getByRole('button', { name: 'Mark Proviso NOT E2' });
    await user.click(notE2Btn);
    let saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '{}');
    expect(saved.roster?.e2Ids).not.toContain('char_4032_provs');

    const notOwnedBtns = screen.getAllByRole('button', { name: /NOT OWNED$/ });
    expect(notOwnedBtns.length).toBeGreaterThan(0);
    const firstLabel = notOwnedBtns[0].getAttribute('aria-label') ?? '';
    await user.click(notOwnedBtns[0]);
    saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '{}');
    expect(saved.roster?.ownedIds.length).toBeLessThan(421);
    expect(firstLabel).toContain('NOT OWNED');
  });
});
