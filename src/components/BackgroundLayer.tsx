import backgrounds from '../data/backgrounds.json';
import { useCompanion } from '../app/CompanionContext';

export interface BackgroundOption {
  id: string;
  title: string;
  category: string;
  description: string;
  assetPath: string | null;
  previewAccent: string;
}

const BACKGROUND_LIST = backgrounds as BackgroundOption[];

export function BackgroundLayer() {
  const {
    state: { appearance },
  } = useCompanion();

  const activeBg =
    BACKGROUND_LIST.find((bg) => bg.id === appearance.backgroundId) ?? BACKGROUND_LIST[0];

  const resolvedUrl = activeBg.assetPath
    ? `${import.meta.env.BASE_URL}${activeBg.assetPath}`
    : null;

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[#0A0C10]">
      {resolvedUrl && (
        <div
          data-testid="background-image-layer"
          className="absolute inset-0 scale-105 bg-cover bg-center transition-all duration-500"
          style={{
            backgroundImage: `url(${resolvedUrl})`,
            filter: `blur(${appearance.blurPx}px)`,
          }}
        />
      )}
      <div
        data-testid="background-scrim-layer"
        className="absolute inset-0 transition-opacity duration-300"
        style={{
          backgroundColor: `rgba(18, 19, 22, ${appearance.overlayOpacity})`,
        }}
      />
    </div>
  );
}
