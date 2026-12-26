import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CompanionProvider } from '../../app/CompanionContext';
import { AppearanceSettingsPage } from './AppearanceSettingsPage';
import { STORAGE_KEY } from '../../core/storage/companionStorage';

describe('AppearanceSettingsPage', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('switches background wallpaper and persists to localStorage', async () => {
    const user = userEvent.setup();
    render(
      <CompanionProvider>
        <AppearanceSettingsPage />
      </CompanionProvider>,
    );

    await user.click(screen.getByRole('button', { name: /Chernobog Ruins/i }));
    expect(window.localStorage.getItem(STORAGE_KEY)).toContain('chernobog-sector');
  });

  it('updates dimming and blur sliders', () => {
    render(
      <CompanionProvider>
        <AppearanceSettingsPage />
      </CompanionProvider>,
    );

    const dimmingSlider = screen.getByLabelText('Overlay Dimming');
    fireEvent.change(dimmingSlider, { target: { value: '0.85' } });
    expect(screen.getByText('85%')).toBeInTheDocument();

    const blurSlider = screen.getByLabelText('Backdrop Blur');
    fireEvent.change(blurSlider, { target: { value: '8' } });
    expect(screen.getByText('8px')).toBeInTheDocument();
  });
});
