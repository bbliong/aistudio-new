import React from 'react';
import {
  Copy,
  Eye,
  EyeOff,
  Move,
  RotateCcw,
  RotateCw,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import {getStagePropDef, STAGE_PROPS, StagePropId} from '../studio/propsCatalog';
import {
  degToRad,
  PROP_BOUNDS,
  PROP_TINT_PRESETS,
  radToDisplayDeg,
  StagePropInstance,
  StagePropTransformPatch,
} from '../studio/propTransform';
import {
  DefaultRoomItemInfo,
  DefaultRoomItemOverride,
  DefaultRoomItemPatch,
} from '../studio/defaultRoomItemTransform';

interface PropTransformToolbarProps {
  selectedProp: StagePropInstance;
  totalCount: number;
  onUpdateTransform: (uid: string, patch: StagePropTransformPatch) => void;
  onRotateByDeg: (uid: string, deltaDeg: number) => void;
  onSwapType: (uid: string, nextPropId: StagePropId) => void;
  onDuplicate: (uid: string) => void;
  onReset: (uid: string) => void;
  onRemove: (uid: string) => void;
  onClose: () => void;
}

export const PropTransformToolbar: React.FC<PropTransformToolbarProps> = ({
  selectedProp,
  totalCount,
  onUpdateTransform,
  onRotateByDeg,
  onSwapType,
  onDuplicate,
  onReset,
  onRemove,
  onClose,
}) => {
  const def = getStagePropDef(selectedProp.propId);
  const displayDeg = radToDisplayDeg(selectedProp.rotY);
  const swatchHex =
    selectedProp.tintHex ??
    (def ? `#${def.colors.primary.toString(16).padStart(6, '0')}` : '#E87A3E');

  return (
    <section
      aria-label="Editor item terpilih"
      data-testid="prop-transform-toolbar"
      className="fixed top-14 left-1/2 -translate-x-1/2 z-20 w-[min(94vw,660px)] bg-[#181411]/[0.94] backdrop-blur-md border border-[#FAF6F0]/15 rounded-xl shadow-[0_12px_32px_rgba(0,0,0,0.48)] px-3 py-2.5 text-[#FAF6F0]"
    >
      {/* Header Row: Selected Item Name + Hint + Quick Actions */}
      <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#FAF6F0]/10">
        <div className="flex items-center gap-1.5 min-w-0">
          <span
            className="w-2.5 h-2.5 rounded-full shrink-0 border border-white/30"
            style={{backgroundColor: swatchHex}}
          />
          <span className="text-xs font-semibold text-[#FAF6F0] truncate">
            {def?.label ?? selectedProp.propId}
          </span>
          {totalCount > 1 && (
            <span className="px-1.5 py-0.5 rounded bg-[#2A231E] text-[10px] font-mono-tabular text-[#D8CEC2] shrink-0">
              {totalCount} item
            </span>
          )}
          <span className="hidden md:inline-flex items-center gap-1 text-[10px] text-[#B8ABA0] truncate">
            <Move className="w-3 h-3 text-[#E87A3E] shrink-0" />
            Geser · Putar bola hijau
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => onDuplicate(selectedProp.uid)}
            title="Duplikat item"
            aria-label="Duplikat item terpilih"
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-medium bg-[#29221D] text-[#E9DFD3] border border-[#FAF6F0]/12 hover:border-[#E87A3E]/60 transition-colors"
          >
            <Copy className="w-3 h-3" />
            Duplikat
          </button>
          <button
            type="button"
            onClick={() => onReset(selectedProp.uid)}
            title="Reset posisi, putaran, ukuran & warna"
            aria-label="Reset item terpilih"
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-medium bg-[#29221D] text-[#E9DFD3] border border-[#FAF6F0]/12 hover:border-[#FAF6F0]/35 transition-colors"
          >
            <SlidersHorizontal className="w-3 h-3" />
            Reset
          </button>
          <button
            type="button"
            onClick={() => onRemove(selectedProp.uid)}
            title="Hapus item dari panggung (Delete)"
            aria-label="Hapus item terpilih"
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-medium bg-[#351F1B] text-[#F7B19D] border border-[#E87A3E]/30 hover:bg-[#492721] transition-colors"
          >
            <Trash2 className="w-3 h-3" />
            Hapus
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup editor item"
            className="p-1 rounded-md text-[#B8ABA0] hover:text-[#FAF6F0] hover:bg-[#29221D] transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Transform Controls Grid: Putar, Ukuran, Posisi X / Tinggi Y / Depan-Belakang Z */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 pt-2">
        {/* Putar (Rotate Y) */}
        <div className="flex items-center gap-1.5">
          <span className="text-[10px] font-medium text-[#C8BDB0] w-11 shrink-0">Putar</span>
          <button
            type="button"
            onClick={() => onRotateByDeg(selectedProp.uid, -45)}
            aria-label="Putar kiri 45 derajat"
            className="p-1 rounded bg-[#27211C] border border-[#FAF6F0]/12 hover:border-[#45C493]/70 text-[#E9DFD3]"
            title="Putar kiri 45° (Q)"
          >
            <RotateCcw className="w-3 h-3" />
          </button>
          <input
            type="range"
            min={0}
            max={359}
            step={1}
            value={displayDeg}
            aria-label="Sudut putar item"
            onChange={(e) =>
              onUpdateTransform(selectedProp.uid, {rotY: degToRad(Number(e.target.value))})
            }
            className="flex-1 accent-[#45C493] h-1.5 cursor-pointer"
          />
          <button
            type="button"
            onClick={() => onRotateByDeg(selectedProp.uid, 45)}
            aria-label="Putar kanan 45 derajat"
            className="p-1 rounded bg-[#27211C] border border-[#FAF6F0]/12 hover:border-[#45C493]/70 text-[#E9DFD3]"
            title="Putar kanan 45° (E)"
          >
            <RotateCw className="w-3 h-3" />
          </button>
          <span
            data-testid="prop-rotation-deg"
            className="text-[10px] font-mono-tabular text-[#8EE2BE] w-8 text-right shrink-0"
          >
            {displayDeg}°
          </span>
        </div>

        {/* Ukuran (Scale) */}
        <div className="flex items-center gap-1.5">
          <span className="text-[10px] font-medium text-[#C8BDB0] w-11 shrink-0">Ukuran</span>
          <button
            type="button"
            onClick={() =>
              onUpdateTransform(selectedProp.uid, {
                scale: Math.max(PROP_BOUNDS.minScale, selectedProp.scale - 0.15),
              })
            }
            aria-label="Perkecil ukuran item"
            className="px-1.5 py-0.5 rounded bg-[#27211C] border border-[#FAF6F0]/12 hover:border-[#E87A3E]/70 text-[11px] leading-none text-[#E9DFD3]"
          >
            −
          </button>
          <input
            type="range"
            min={PROP_BOUNDS.minScale}
            max={PROP_BOUNDS.maxScale}
            step={0.05}
            value={selectedProp.scale}
            aria-label="Ukuran skala item"
            onChange={(e) =>
              onUpdateTransform(selectedProp.uid, {scale: Number(e.target.value)})
            }
            className="flex-1 accent-[#E87A3E] h-1.5 cursor-pointer"
          />
          <button
            type="button"
            onClick={() =>
              onUpdateTransform(selectedProp.uid, {
                scale: Math.min(PROP_BOUNDS.maxScale, selectedProp.scale + 0.15),
              })
            }
            aria-label="Perbesar ukuran item"
            className="px-1.5 py-0.5 rounded bg-[#27211C] border border-[#FAF6F0]/12 hover:border-[#E87A3E]/70 text-[11px] leading-none text-[#E9DFD3]"
          >
            +
          </button>
          <span
            data-testid="prop-scale-val"
            className="text-[10px] font-mono-tabular text-[#F6A678] w-9 text-right shrink-0"
          >
            {selectedProp.scale.toFixed(2)}×
          </span>
        </div>

        {/* Posisi Kiri-Kanan (X) & Depan-Belakang (Z) */}
        <div className="flex items-center gap-1.5">
          <span className="text-[10px] font-medium text-[#C8BDB0] w-11 shrink-0">Kiri/Kn</span>
          <input
            type="range"
            min={PROP_BOUNDS.minX}
            max={PROP_BOUNDS.maxX}
            step={0.05}
            value={selectedProp.x}
            aria-label="Posisi horizontal item"
            onChange={(e) =>
              onUpdateTransform(selectedProp.uid, {x: Number(e.target.value)})
            }
            className="flex-1 accent-[#E87A3E] h-1.5 cursor-pointer"
          />
          <span
            data-testid="prop-pos-x"
            className="text-[10px] font-mono-tabular text-[#D8CEC2] w-10 text-right shrink-0"
          >
            {selectedProp.x.toFixed(2)}
          </span>
        </div>

        {/* Tinggi (Y) & Kedalaman (Z) */}
        <div className="grid grid-cols-2 gap-2">
          <div className="flex items-center gap-1">
            <span className="text-[10px] font-medium text-[#C8BDB0] shrink-0">Tinggi</span>
            <input
              type="range"
              min={PROP_BOUNDS.minY}
              max={PROP_BOUNDS.maxY}
              step={0.05}
              value={selectedProp.y}
              aria-label="Ketinggian item"
              onChange={(e) =>
                onUpdateTransform(selectedProp.uid, {y: Number(e.target.value)})
              }
              className="flex-1 min-w-0 accent-[#E87A3E] h-1.5 cursor-pointer"
            />
            <span
              data-testid="prop-pos-y"
              className="text-[10px] font-mono-tabular text-[#D8CEC2] w-7 text-right shrink-0"
            >
              {selectedProp.y.toFixed(1)}
            </span>
          </div>
          <div className="flex items-center gap-1">
            <span className="text-[10px] font-medium text-[#C8BDB0] shrink-0">Jarak</span>
            <input
              type="range"
              min={PROP_BOUNDS.minZ}
              max={PROP_BOUNDS.maxZ}
              step={0.05}
              value={selectedProp.z}
              aria-label="Kedalaman jarak item"
              onChange={(e) =>
                onUpdateTransform(selectedProp.uid, {z: Number(e.target.value)})
              }
              className="flex-1 min-w-0 accent-[#E87A3E] h-1.5 cursor-pointer"
            />
            <span
              data-testid="prop-pos-z"
              className="text-[10px] font-mono-tabular text-[#D8CEC2] w-8 text-right shrink-0"
            >
              {selectedProp.z.toFixed(1)}
            </span>
          </div>
        </div>
      </div>

      {/* Bottom Row: Ubah Warna (Pastel Swatches) + Ganti Item (Swap Type) */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 mt-2 border-t border-[#FAF6F0]/10">
        <div className="flex items-center gap-1.5">
          <span className="text-[10px] font-medium text-[#C8BDB0]">Warna:</span>
          <div className="flex items-center gap-1">
            {PROP_TINT_PRESETS.map((preset) => {
              const isSelected = (selectedProp.tintHex ?? null) === preset.hex;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() =>
                    onUpdateTransform(selectedProp.uid, {tintHex: preset.hex})
                  }
                  title={`Warna ${preset.label}`}
                  aria-label={`Ubah warna item ke ${preset.label}`}
                  aria-pressed={isSelected}
                  className={`w-4 h-4 rounded-full border transition-transform ${
                    isSelected
                      ? 'scale-115 border-[#FAF6F0] ring-1 ring-[#E87A3E]'
                      : 'border-white/25 hover:scale-110'
                  }`}
                  style={
                    preset.hex
                      ? {backgroundColor: preset.hex}
                      : {
                          background:
                            'conic-gradient(#F39D7E, #F4D47A, #88CBAF, #8BBCE6, #EE9BB5, #F39D7E)',
                        }
                  }
                />
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <label
            htmlFor="prop-swap-select"
            className="text-[10px] font-medium text-[#C8BDB0] shrink-0"
          >
            Ganti Item:
          </label>
          <select
            id="prop-swap-select"
            aria-label="Ganti jenis item terpilih"
            value={selectedProp.propId}
            onChange={(e) => onSwapType(selectedProp.uid, e.target.value as StagePropId)}
            className="px-2 py-0.5 rounded-md text-[11px] bg-[#241E1A] text-[#FAF6F0] border border-[#FAF6F0]/15 focus:outline-none focus:border-[#E87A3E] max-w-[180px]"
          >
            {STAGE_PROPS.map((prop) => (
              <option key={prop.id} value={prop.id}>
                {prop.label}
              </option>
            ))}
          </select>
        </div>
      </div>
    </section>
  );
};

interface DefaultRoomItemToolbarProps {
  item: DefaultRoomItemInfo;
  state: DefaultRoomItemOverride;
  onUpdateTransform: (id: string, patch: DefaultRoomItemPatch) => void;
  onRotateByDeg: (id: string, deltaDeg: number) => void;
  onToggleHidden: (id: string) => void;
  onReset: (id: string) => void;
  onClose: () => void;
}

export const DefaultRoomItemToolbar: React.FC<DefaultRoomItemToolbarProps> = ({
  item,
  state,
  onUpdateTransform,
  onRotateByDeg,
  onToggleHidden,
  onReset,
  onClose,
}) => {
  const displayDeg = radToDisplayDeg(state.rotY);

  return (
    <section
      aria-label="Editor item bawaan ruangan"
      data-testid="default-item-transform-toolbar"
      className="fixed top-14 left-1/2 -translate-x-1/2 z-20 w-[min(94vw,640px)] bg-[#181411]/[0.94] backdrop-blur-md border border-[#E87A3E]/30 rounded-xl shadow-[0_12px_32px_rgba(0,0,0,0.48)] px-3 py-2.5 text-[#FAF6F0]"
    >
      {/* Single-Row Header: Item Name + Badge + Hint + Actions */}
      <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#FAF6F0]/10">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="w-2.5 h-2.5 rounded-full shrink-0 bg-[#E87A3E] border border-white/30" />
          <span
            data-testid="default-item-label"
            className="text-xs font-semibold text-[#FAF6F0] truncate"
          >
            {item.label}
          </span>
          <span className="px-1.5 py-0.5 rounded bg-[#2A231E] text-[10px] font-medium text-[#F5C595] border border-[#E87A3E]/30 shrink-0">
            Bawaan
          </span>
          <span className="hidden md:inline-flex items-center gap-1 text-[10px] text-[#B8ABA0] truncate">
            <Move className="w-3 h-3 text-[#E87A3E] shrink-0" />
            Geser · Putar bola hijau
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            data-testid="default-item-btn-reset"
            onClick={() => onReset(item.id)}
            title="Kembalikan posisi, putaran & ukuran bawaan"
            aria-label="Reset item bawaan"
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-medium bg-[#29221D] text-[#E9DFD3] border border-[#FAF6F0]/12 hover:border-[#FAF6F0]/35 transition-colors"
          >
            <SlidersHorizontal className="w-3 h-3" />
            Reset
          </button>
          <button
            type="button"
            data-testid="default-item-btn-hide"
            onClick={() => onToggleHidden(item.id)}
            title={state.hidden ? 'Tampilkan kembali item' : 'Sembunyikan item (Delete)'}
            aria-label={state.hidden ? 'Tampilkan item bawaan' : 'Sembunyikan item bawaan'}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-medium bg-[#351F1B] text-[#F7B19D] border border-[#E87A3E]/30 hover:bg-[#492721] transition-colors"
          >
            {state.hidden ? (
              <>
                <Eye className="w-3 h-3" />
                Tampilkan
              </>
            ) : (
              <>
                <EyeOff className="w-3 h-3" />
                Sembunyikan
              </>
            )}
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup editor item bawaan"
            className="p-1 rounded-md text-[#B8ABA0] hover:text-[#FAF6F0] hover:bg-[#29221D] transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Transform Controls Grid: Putar, Ukuran, Kiri/Kn, Tinggi & Jarak */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 pt-2">
        {/* Putar (Rotate Y) */}
        <div className="flex items-center gap-1.5">
          <span className="text-[10px] font-medium text-[#C8BDB0] w-11 shrink-0">Putar</span>
          <button
            type="button"
            data-testid="default-item-rot-left"
            onClick={() => onRotateByDeg(item.id, -45)}
            aria-label="Putar kiri 45 derajat"
            className="p-1 rounded bg-[#27211C] border border-[#FAF6F0]/12 hover:border-[#45C493]/70 text-[#E9DFD3]"
            title="Putar kiri 45° (Q)"
          >
            <RotateCcw className="w-3 h-3" />
          </button>
          <input
            type="range"
            min={0}
            max={359}
            step={1}
            value={displayDeg}
            aria-label="Sudut putar item bawaan"
            onChange={(e) => onUpdateTransform(item.id, {rotY: degToRad(Number(e.target.value))})}
            className="flex-1 accent-[#45C493] h-1.5 cursor-pointer"
          />
          <button
            type="button"
            data-testid="default-item-rot-right"
            onClick={() => onRotateByDeg(item.id, 45)}
            aria-label="Putar kanan 45 derajat"
            className="p-1 rounded bg-[#27211C] border border-[#FAF6F0]/12 hover:border-[#45C493]/70 text-[#E9DFD3]"
            title="Putar kanan 45° (E)"
          >
            <RotateCw className="w-3 h-3" />
          </button>
          <span
            data-testid="default-item-rotation-deg"
            className="text-[10px] font-mono-tabular text-[#8EE2BE] w-8 text-right shrink-0"
          >
            {displayDeg}°
          </span>
        </div>

        {/* Ukuran (Scale) */}
        <div className="flex items-center gap-1.5">
          <span className="text-[10px] font-medium text-[#C8BDB0] w-11 shrink-0">Ukuran</span>
          <button
            type="button"
            onClick={() =>
              onUpdateTransform(item.id, {
                scale: Math.max(PROP_BOUNDS.minScale, state.scale - 0.15),
              })
            }
            aria-label="Perkecil ukuran item bawaan"
            className="px-1.5 py-0.5 rounded bg-[#27211C] border border-[#FAF6F0]/12 hover:border-[#E87A3E]/70 text-[11px] leading-none text-[#E9DFD3]"
          >
            −
          </button>
          <input
            type="range"
            min={PROP_BOUNDS.minScale}
            max={PROP_BOUNDS.maxScale}
            step={0.05}
            value={state.scale}
            aria-label="Ukuran skala item bawaan"
            onChange={(e) => onUpdateTransform(item.id, {scale: Number(e.target.value)})}
            className="flex-1 accent-[#E87A3E] h-1.5 cursor-pointer"
          />
          <button
            type="button"
            data-testid="default-item-scale-up"
            onClick={() =>
              onUpdateTransform(item.id, {
                scale: Math.min(PROP_BOUNDS.maxScale, state.scale + 0.15),
              })
            }
            aria-label="Perbesar ukuran item bawaan"
            className="px-1.5 py-0.5 rounded bg-[#27211C] border border-[#FAF6F0]/12 hover:border-[#E87A3E]/70 text-[11px] leading-none text-[#E9DFD3]"
          >
            +
          </button>
          <span
            data-testid="default-item-scale-val"
            className="text-[10px] font-mono-tabular text-[#F6A678] w-9 text-right shrink-0"
          >
            {state.scale.toFixed(2)}×
          </span>
        </div>

        {/* Posisi Kiri-Kanan (X) */}
        <div className="flex items-center gap-1.5">
          <span className="text-[10px] font-medium text-[#C8BDB0] w-11 shrink-0">Kiri/Kn</span>
          <input
            type="range"
            min={PROP_BOUNDS.minX}
            max={PROP_BOUNDS.maxX}
            step={0.05}
            value={state.x}
            aria-label="Posisi horizontal item bawaan"
            onChange={(e) => onUpdateTransform(item.id, {x: Number(e.target.value)})}
            className="flex-1 accent-[#E87A3E] h-1.5 cursor-pointer"
          />
          <span
            data-testid="default-item-pos-x"
            className="text-[10px] font-mono-tabular text-[#D8CEC2] w-10 text-right shrink-0"
          >
            {state.x.toFixed(2)}
          </span>
        </div>

        {/* Tinggi (Y) & Kedalaman (Z) */}
        <div className="grid grid-cols-2 gap-2">
          <div className="flex items-center gap-1">
            <span className="text-[10px] font-medium text-[#C8BDB0] shrink-0">Tinggi</span>
            <input
              type="range"
              min={PROP_BOUNDS.minY}
              max={PROP_BOUNDS.maxY}
              step={0.05}
              value={state.y}
              aria-label="Ketinggian item bawaan"
              onChange={(e) => onUpdateTransform(item.id, {y: Number(e.target.value)})}
              className="flex-1 min-w-0 accent-[#E87A3E] h-1.5 cursor-pointer"
            />
            <span
              data-testid="default-item-pos-y"
              className="text-[10px] font-mono-tabular text-[#D8CEC2] w-7 text-right shrink-0"
            >
              {state.y.toFixed(1)}
            </span>
          </div>
          <div className="flex items-center gap-1">
            <span className="text-[10px] font-medium text-[#C8BDB0] shrink-0">Jarak</span>
            <input
              type="range"
              min={PROP_BOUNDS.minZ}
              max={PROP_BOUNDS.maxZ}
              step={0.05}
              value={state.z}
              aria-label="Kedalaman jarak item bawaan"
              onChange={(e) => onUpdateTransform(item.id, {z: Number(e.target.value)})}
              className="flex-1 min-w-0 accent-[#E87A3E] h-1.5 cursor-pointer"
            />
            <span
              data-testid="default-item-pos-z"
              className="text-[10px] font-mono-tabular text-[#D8CEC2] w-8 text-right shrink-0"
            >
              {state.z.toFixed(1)}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
};
