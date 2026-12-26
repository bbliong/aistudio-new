import React from 'react';
import {
  Eye,
  EyeOff,
  Flame,
  Lightbulb,
  Plus,
  Power,
  Sparkles,
  Sun,
  Trash2,
} from 'lucide-react';
import {
  MAX_STAGE_LIGHTS,
  STAGE_LIGHT_COLOR_SWATCHES,
  STAGE_LIGHT_PRESETS,
  StageLightItem,
  StageLightPresetDef,
  StageLightType,
  StageLightsSettings,
} from '../studio/stageLights';

interface StageLightsPanelProps {
  settings: StageLightsSettings;
  compact?: boolean;
  onToggleEnabled: () => void;
  onToggleHandles: () => void;
  onSelectLight: (id: string) => void;
  onPatchLight: (id: string, patch: Partial<StageLightItem>) => void;
  onAddLight: () => void;
  onRemoveLight: (id: string) => void;
  onApplyPreset: (presetId: StageLightPresetDef['id']) => void;
}

const LIGHT_TYPE_OPTIONS: Array<{
  id: StageLightType;
  label: string;
  title: string;
  Icon: typeof Sun;
}> = [
  {id: 'ambient', label: 'Bulat', title: 'Cahaya bulat menyebar ke segala arah', Icon: Sun},
  {id: 'spotlight', label: 'Sorot', title: 'Lampu sorot kerucut dengan arah sudut', Icon: Sparkles},
  {id: 'rim', label: 'Lentera', title: 'Cahaya lentera pekat yang hangat', Icon: Flame},
];

export const StageLightsPanel: React.FC<StageLightsPanelProps> = ({
  settings,
  compact = false,
  onToggleEnabled,
  onToggleHandles,
  onSelectLight,
  onPatchLight,
  onAddLight,
  onRemoveLight,
  onApplyPreset,
}) => {
  const activeLight =
    settings.lights.find((l) => l.id === settings.selectedLightId) ?? settings.lights[0] ?? null;
  const canAddMore = settings.lights.length < MAX_STAGE_LIGHTS;

  return (
    <div
      data-testid={compact ? 'stage-lights-popover-panel' : 'stage-lights-dock-panel'}
      className={
        compact
          ? 'space-y-3'
          : 'space-y-2.5 p-2.5 rounded-lg bg-[#201A15] border border-[#FFD084]/25'
      }
    >
      {/* Header Row: Title (in dock) + Master Power & Handle Visibility */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        {!compact ? (
          <div className="flex items-center gap-1.5">
            <Lightbulb className="w-3.5 h-3.5 text-[#FFD084]" />
            <span className="text-xs font-semibold text-[#FAF6F0]">
              Lampu Panggung (Geser di Layar)
            </span>
          </div>
        ) : (
          <span className="text-[11px] font-medium text-[#B8ADA0]">
            Mode &amp; Tampilan
          </span>
        )}

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            data-testid="btn-toggle-light-handles"
            aria-pressed={settings.showHandles}
            onClick={onToggleHandles}
            title={
              settings.showHandles
                ? 'Sembunyikan ikon gagang lampu di layar (cahaya tetap menyala)'
                : 'Tampilkan ikon gagang lampu agar bisa digeser di layar'
            }
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium border transition-colors whitespace-nowrap ${
              settings.showHandles
                ? 'bg-[#2B231D] text-[#FAF6F0] border-[#FAF6F0]/18 hover:bg-[#362C24]'
                : 'bg-[#161210] text-[#9E9388] border-[#FAF6F0]/10 hover:text-[#FAF6F0]'
            }`}
          >
            {settings.showHandles ? (
              <>
                <Eye className="w-3 h-3 text-[#FFD084]" />
                <span>Gagang</span>
              </>
            ) : (
              <>
                <EyeOff className="w-3 h-3" />
                <span>Sembunyi</span>
              </>
            )}
          </button>

          <button
            type="button"
            data-testid="btn-toggle-lights-enabled"
            aria-pressed={settings.enabled}
            onClick={onToggleEnabled}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold border transition-colors whitespace-nowrap ${
              settings.enabled
                ? 'bg-[#E87A3E] text-[#181411] border-[#E87A3E]'
                : 'bg-[#161210] text-[#9E9388] border-[#FAF6F0]/12 hover:text-[#FAF6F0]'
            }`}
          >
            <Power className="w-3 h-3" />
            <span>{settings.enabled ? 'Aktif' : 'Mati'}</span>
          </button>
        </div>
      </div>

      {/* Quick Studio Lighting Presets */}
      <div className={`grid gap-1.5 ${compact ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-4'}`}>
        {STAGE_LIGHT_PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            data-testid={`light-preset-${preset.id}`}
            title={preset.description}
            onClick={() => onApplyPreset(preset.id)}
            className="flex items-center gap-1.5 px-2 py-1.5 rounded-md bg-[#181411] hover:bg-[#2B241E] border border-[#FAF6F0]/12 hover:border-[#FFD084]/45 text-[11px] font-medium text-[#E8DFD5] hover:text-[#FAF6F0] transition-colors text-left truncate"
          >
            <span
              className="w-2.5 h-2.5 rounded-full shrink-0 border border-[#181411]/40"
              style={{backgroundColor: preset.lights[0]?.colorHex ?? '#FFD084'}}
              aria-hidden="true"
            />
            <span className="truncate">{preset.label}</span>
          </button>
        ))}
      </div>

      {/* Lamp Tabs + Add Lamp Button */}
      <div className="flex flex-wrap items-center gap-1.5">
        {settings.lights.map((lamp, idx) => {
          const isSelected = activeLight?.id === lamp.id;
          return (
            <button
              key={lamp.id}
              type="button"
              data-testid={`light-tab-${idx + 1}`}
              aria-pressed={isSelected}
              onClick={() => onSelectLight(lamp.id)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium border transition-colors ${
                isSelected
                  ? 'bg-[#312821] text-[#FAF6F0] border-[#FFD084]/75 font-semibold'
                  : 'bg-[#171310] text-[#B8ADA0] border-[#FAF6F0]/10 hover:text-[#FAF6F0] hover:bg-[#241E19]'
              }`}
            >
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0 border border-[#181411]/40"
                style={{
                  backgroundColor: lamp.enabled ? lamp.colorHex : '#574E47',
                }}
                aria-hidden="true"
              />
              <span>Lampu {idx + 1}</span>
            </button>
          );
        })}

        {canAddMore && (
          <button
            type="button"
            data-testid="btn-add-stage-light"
            onClick={onAddLight}
            title={`Tambah lampu baru (maksimal ${MAX_STAGE_LIGHTS})`}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium bg-[#181411] hover:bg-[#2A231D] text-[#F5D2A8] border border-dashed border-[#FFD084]/35 hover:border-[#FFD084]/70 transition-colors"
          >
            <Plus className="w-3 h-3" />
            <span>Tambah</span>
          </button>
        )}
      </div>

      {/* Selected Lamp Controls */}
      {activeLight && (
        <div
          className={`space-y-2.5 pt-2 border-t border-[#FAF6F0]/10 transition-opacity ${
            settings.enabled ? 'opacity-100' : 'opacity-45 pointer-events-none'
          }`}
        >
          {/* Lamp Type + Per-Lamp Power + Remove */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div
              role="group"
              aria-label="Jenis lampu"
              className="inline-flex items-center gap-0.5 p-0.5 rounded-md bg-[#161210] border border-[#FAF6F0]/12"
            >
              {LIGHT_TYPE_OPTIONS.map(({id, label, title, Icon}) => {
                const active = activeLight.type === id;
                return (
                  <button
                    key={id}
                    type="button"
                    data-testid={`light-type-${id}`}
                    aria-pressed={active}
                    title={title}
                    onClick={() => onPatchLight(activeLight.id, {type: id})}
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium transition-colors ${
                      active
                        ? 'bg-[#E87A3E] text-[#181411] font-semibold'
                        : 'text-[#B8ADA0] hover:text-[#FAF6F0]'
                    }`}
                  >
                    <Icon className="w-3 h-3 shrink-0" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-pressed={activeLight.enabled}
                onClick={() => onPatchLight(activeLight.id, {enabled: !activeLight.enabled})}
                className={`px-2 py-1 rounded-md text-[11px] font-medium border transition-colors ${
                  activeLight.enabled
                    ? 'bg-[#29221B] text-[#FAF6F0] border-[#FAF6F0]/14'
                    : 'bg-[#161210] text-[#8E8379] border-[#FAF6F0]/10'
                }`}
              >
                {activeLight.enabled ? 'Nyala' : 'Redup'}
              </button>

              {settings.lights.length > 1 && (
                <button
                  type="button"
                  data-testid="btn-remove-stage-light"
                  onClick={() => onRemoveLight(activeLight.id)}
                  aria-label={`Hapus ${activeLight.label}`}
                  title={`Hapus ${activeLight.label}`}
                  className="inline-flex items-center justify-center p-1.5 rounded-md bg-[#2A1916] hover:bg-[#3C211C] text-[#F2A699] border border-[#F28B7D]/25 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Color Swatches + Custom Color Picker */}
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] text-[#B8ADA0] shrink-0">Warna</span>
            <div className="flex items-center gap-1.5 flex-wrap justify-end">
              {STAGE_LIGHT_COLOR_SWATCHES.map((swatch) => {
                const selected =
                  activeLight.colorHex.toLowerCase() === swatch.hex.toLowerCase();
                return (
                  <button
                    key={swatch.hex}
                    type="button"
                    title={swatch.label}
                    aria-label={`Warna ${swatch.label}`}
                    aria-pressed={selected}
                    onClick={() => onPatchLight(activeLight.id, {colorHex: swatch.hex})}
                    className={`w-5 h-5 rounded-full border transition-transform hover:scale-110 ${
                      selected
                        ? 'border-[#FAF6F0] ring-2 ring-[#E87A3E] scale-105'
                        : 'border-[#FAF6F0]/25'
                    }`}
                    style={{backgroundColor: swatch.hex}}
                  />
                );
              })}
              <label
                title="Pilih warna cahaya kustom"
                className="relative inline-flex items-center justify-center w-6 h-5 rounded border border-[#FAF6F0]/22 bg-[#181411] overflow-hidden cursor-pointer"
              >
                <input
                  type="color"
                  aria-label="Warna lampu kustom"
                  value={activeLight.colorHex}
                  onChange={(e) => onPatchLight(activeLight.id, {colorHex: e.target.value})}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
                <span
                  className="w-full h-full block"
                  style={{
                    background:
                      'conic-gradient(#FFD084, #FF8E6E, #F2A7D6, #8CC6FF, #7EE3C3, #FFD084)',
                  }}
                />
              </label>
            </div>
          </div>

          {/* Intensity, Spread Radius, 3D Depth & Spotlight Beam Angle Sliders */}
          <div className={`grid gap-2.5 ${compact ? 'grid-cols-1' : 'grid-cols-2 sm:grid-cols-3'}`}>
            <label className="flex flex-col gap-1">
              <span className="flex justify-between text-[11px] text-[#B8ADA0]">
                <span>Terang</span>
                <span className="font-mono-tabular text-[#E9DFD3]">
                  {Math.round(activeLight.intensity * 100)}%
                </span>
              </span>
              <input
                type="range"
                min={0.15}
                max={1.5}
                step={0.05}
                value={activeLight.intensity}
                onChange={(e) =>
                  onPatchLight(activeLight.id, {intensity: Number(e.target.value)})
                }
                className="studio-slider w-full"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="flex justify-between text-[11px] text-[#B8ADA0]">
                <span>Sebaran</span>
                <span className="font-mono-tabular text-[#E9DFD3]">
                  {Math.round(activeLight.radius * 100)}%
                </span>
              </span>
              <input
                type="range"
                min={0.18}
                max={0.85}
                step={0.02}
                value={activeLight.radius}
                onChange={(e) =>
                  onPatchLight(activeLight.id, {radius: Number(e.target.value)})
                }
                className="studio-slider w-full"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="flex justify-between text-[11px] text-[#B8ADA0]">
                <span>Kedalaman 3D</span>
                <span className="font-mono-tabular text-[#E9DFD3]">
                  {activeLight.depthZ >= 0 ? `+${activeLight.depthZ.toFixed(1)}` : activeLight.depthZ.toFixed(1)}
                </span>
              </span>
              <input
                type="range"
                min={-2.5}
                max={3.5}
                step={0.2}
                value={activeLight.depthZ}
                onChange={(e) =>
                  onPatchLight(activeLight.id, {depthZ: Number(e.target.value)})
                }
                className="studio-slider w-full"
              />
            </label>

            {activeLight.type === 'spotlight' && (
              <label className={`flex flex-col gap-1 ${compact ? '' : 'col-span-2 sm:col-span-3'}`}>
                <span className="flex justify-between text-[11px] text-[#B8ADA0]">
                  <span>Arah Sorot</span>
                  <span className="font-mono-tabular text-[#E9DFD3]">
                    {Math.round(activeLight.beamAngleDeg)}°
                  </span>
                </span>
                <input
                  type="range"
                  min={-65}
                  max={65}
                  step={2}
                  value={activeLight.beamAngleDeg}
                  onChange={(e) =>
                    onPatchLight(activeLight.id, {beamAngleDeg: Number(e.target.value)})
                  }
                  className="studio-slider w-full"
                />
              </label>
            )}
          </div>

          <p className="text-[11px] leading-snug text-[#9C9186]">
            Geser ikon lampu langsung di panggung (atau tekan tombol panah saat dipilih) untuk mengatur arah cahaya 2D &amp; 3D.
          </p>
        </div>
      )}
    </div>
  );
};
