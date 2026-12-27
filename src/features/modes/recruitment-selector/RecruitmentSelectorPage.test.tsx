import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CompanionProvider } from '../../../app/CompanionContext';
import { RecruitmentSelectorPage } from './RecruitmentSelectorPage';

describe('RecruitmentSelectorPage', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('allows selecting up to 5 tags, disables a 6th tag, and displays matching operators', async () => {
    const user = userEvent.setup();
    render(
      <CompanionProvider>
        <RecruitmentSelectorPage />
      </CompanionProvider>,
    );

    await user.click(screen.getByRole('button', { name: 'Specialist' }));
    await user.click(screen.getByRole('button', { name: 'Fast-Redeploy' }));
    await user.click(screen.getByRole('button', { name: 'Robot' }));
    await user.click(screen.getByRole('button', { name: 'Melee' }));
    await user.click(screen.getByRole('button', { name: 'DPS' }));

    expect(screen.getByText('5 / 5')).toBeInTheDocument();
    // 6th tag should be disabled
    expect(screen.getByRole('button', { name: 'Guard' })).toBeDisabled();

    // Matching operators should appear
    expect(screen.getAllByText('Gravel').length).toBeGreaterThan(0);
    expect(screen.getAllByText('THRM-EX').length).toBeGreaterThan(0);
  });

  it('displays guaranteed 4★+ tags & combinations and 1★ Robot guide tabs', async () => {
    const user = userEvent.setup();
    render(
      <CompanionProvider>
        <RecruitmentSelectorPage />
      </CompanionProvider>,
    );

    await user.click(screen.getByRole('button', { name: /4★\+ Combos/i }));
    expect(await screen.findByText(/Guaranteed 4★\+ Tags & Combinations/i)).toBeInTheDocument();
    expect(screen.getAllByText('Fast-Redeploy').length).toBeGreaterThan(0);

    await user.click(screen.getByRole('button', { name: /1★ Robots/i }));
    expect(await screen.findByText('1★ Robot Recruitment Guide')).toBeInTheDocument();
    expect(screen.getByText('Lancet-2')).toBeInTheDocument();
    expect(screen.getByText('Castle-3')).toBeInTheDocument();
    expect(screen.getByText('THRM-EX')).toBeInTheDocument();
  });
});
