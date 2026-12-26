import { useState } from 'react';
import { Check, Download, RotateCcw, Upload } from 'lucide-react';
import backgrounds from '../../data/backgrounds.json';
import { useCompanion } from '../../app/CompanionContext';
import type { BackgroundOption } from '../../components/BackgroundLayer';
import { ChamferCard } from '../../components/ChamferCard';
import { StatusBadge } from '../../components/StatusBadge';
import { TacticalButton } from '../../components/TacticalButton';

const BACKGROUND_LIST = backgrounds as BackgroundOption[];

export function AppearanceSettingsPage() {
  const { state, updateAppearance, exportBackup, importBackup, resetAll } = useCompanion();
  const [importText, setImportText] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleDownloadBackup = () => {
    const json = exportBackup();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'arknights-companion-backup.json';
    link.click();
    URL.revokeObjectURL(url);
    setFeedback('Backup JSON exported.');
  };

  const handleImport = () => {
    try {
      importBackup(importText);
      setImportText('');
      setFeedback('Backup imported successfully.');
    } catch {
      setFeedback('Invalid JSON backup. Please check the pasted data.');
    }
  };

  return (
    <div className="space-y-6">
      <ChamferCard
        title="Background Wallpaper"
        rightSlot={<StatusBadge label={state.appearance.backgroundId} tone="cyan" />}
      >
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {BACKGROUND_LIST.map((bg) => {
            const selected = state.appearance.backgroundId === bg.id;
            const thumbUrl = bg.assetPath ? `${import.meta.env.BASE_URL}${bg.assetPath}` : null;
            return (
              <button
                key={bg.id}
                type="button"
                onClick={() => updateAppearance({ backgroundId: bg.id })}
                className={`chamfer-sm group relative flex cursor-pointer flex-col overflow-hidden border text-left transition-all ${
                  selected
                    ? 'border-cyan-400 ring-1 ring-cyan-400/50'
                    : 'border-white/10 hover:border-white/30'
                }`}
              >
                <div
                  className="relative h-28 w-full bg-[#0A0C10] bg-cover bg-center"
                  style={thumbUrl ? { backgroundImage: `url(${thumbUrl})` } : undefined}
                >
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0A0C10] via-transparent to-transparent" />
                  <span
                    className="absolute top-2 left-2 px-1.5 py-0.5 font-mono text-[10px] uppercase"
                    style={{ backgroundColor: 'rgba(10,12,16,0.8)', color: bg.previewAccent }}
                  >
                    {bg.category}
                  </span>
                  {selected && (
                    <span className="absolute top-2 right-2 flex h-6 w-6 items-center justify-center bg-cyan-400 text-slate-950">
                      <Check className="h-4 w-4" />
                    </span>
                  )}
                </div>
                <div className="bg-[#12161E] p-3">
                  <p className="font-mono text-xs font-semibold text-slate-100">{bg.title}</p>
                  <p className="mt-1 text-xs text-slate-400">{bg.description}</p>
                </div>
              </button>
            );
          })}
        </div>

        <div className="mt-6 grid gap-5 border-t border-white/10 pt-5 sm:grid-cols-2">
          <label className="block space-y-2">
            <div className="flex justify-between font-mono text-xs text-slate-300">
              <span>Overlay Dimming</span>
              <span className="text-cyan-300">
                {Math.round(state.appearance.overlayOpacity * 100)}%
              </span>
            </div>
            <input
              aria-label="Overlay Dimming"
              type="range"
              min={0.4}
              max={0.95}
              step={0.05}
              value={state.appearance.overlayOpacity}
              onChange={(e) => updateAppearance({ overlayOpacity: Number(e.target.value) })}
              className="w-full accent-cyan-400"
            />
          </label>

          <label className="block space-y-2">
            <div className="flex justify-between font-mono text-xs text-slate-300">
              <span>Backdrop Blur</span>
              <span className="text-cyan-300">{state.appearance.blurPx}px</span>
            </div>
            <input
              aria-label="Backdrop Blur"
              type="range"
              min={0}
              max={12}
              step={1}
              value={state.appearance.blurPx}
              onChange={(e) => updateAppearance({ blurPx: Number(e.target.value) })}
              className="w-full accent-cyan-400"
            />
          </label>
        </div>
      </ChamferCard>

      <ChamferCard
        title="Local Data Backup"
        accent="amber"
      >
        <div className="flex flex-wrap gap-3">
          <TacticalButton variant="primary" onClick={handleDownloadBackup}>
            <Download className="h-4 w-4" />
            Export JSON Backup
          </TacticalButton>
          <TacticalButton
            variant="danger"
            onClick={() => {
              resetAll();
              setFeedback('Local state reset to defaults.');
            }}
          >
            <RotateCcw className="h-4 w-4" />
            Reset Defaults
          </TacticalButton>
        </div>

        <div className="mt-4 space-y-2">
          <label htmlFor="import-json" className="block font-mono text-xs text-slate-300">
            Paste JSON Backup to Restore
          </label>
          <textarea
            id="import-json"
            rows={3}
            value={importText}
            onChange={(e) => setImportText(e.target.value)}
            placeholder='{"version": 1, "appearance": ...}'
            className="w-full border border-white/15 bg-black/40 p-2.5 font-mono text-xs text-slate-200 focus:border-cyan-400 focus:outline-none"
          />
          <TacticalButton
            variant="secondary"
            disabled={!importText.trim()}
            onClick={handleImport}
          >
            <Upload className="h-4 w-4" />
            Import Backup
          </TacticalButton>
        </div>

        {feedback && (
          <p role="status" className="mt-3 font-mono text-xs text-cyan-300">
            {feedback}
          </p>
        )}
      </ChamferCard>
    </div>
  );
}
