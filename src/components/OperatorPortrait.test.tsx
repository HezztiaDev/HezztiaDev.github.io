import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { OperatorPortrait } from './OperatorPortrait';

describe('OperatorPortrait', () => {
  it('uses ArknightsAssets2 en branch URL and falls back to local silhouette on error', () => {
    render(<OperatorPortrait operatorId="char_002_amiya" operatorName="Amiya" />);
    const img = screen.getByRole('img', { name: 'Amiya' }) as HTMLImageElement;

    expect(img.src).toContain('ArknightsAssets/ArknightsAssets2/en/assets/dyn/arts/charavatars/char_002_amiya.png');

    fireEvent.error(img);
    expect(img.src).toContain('Aceship/Arknight-Images/main/avatars/char_002_amiya.png');

    fireEvent.error(img);
    expect(img.src).toContain('assets/fallback/operator-silhouette.svg');
  });
});
