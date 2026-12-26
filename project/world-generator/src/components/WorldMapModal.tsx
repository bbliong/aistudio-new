import React, {useEffect, useMemo, useState} from 'react';
import {
  ArrowLeft,
  Building2,
  ChevronLeft,
  ChevronRight,
  Compass,
  Home,
  LayoutGrid,
  Map as MapIcon,
  MapPin,
  Maximize2,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import {
  ROOM_PLATES,
  RoomPlateDef,
  RoomPlateId,
  WORLD_DISTRICTS,
  WORLD_MAP_IMAGE_URL,
  WORLD_MAP_PINS,
  WorldDistrictId,
  WorldMapPinDef,
} from '../studio/catalog';
import {
  PovAuditFilter,
  RoomPovDef,
  RoomPovId,
  countRasterPovs,
  filterRoomsForAudit,
  getRoomPovs,
  hasAllRasterPovs,
  isRasterAssetUrl,
} from '../studio/roomPovs';

type WorldMapViewMode = 'map' | 'grid_pov';

interface WorldMapModalProps {
  open: boolean;
  activeRoomPlateId: RoomPlateId;
  activeRoomPovId?: RoomPovId;
  onClose: () => void;
  onSelectRoom: (id: RoomPlateId, povId?: RoomPovId) => void;
  onOpenTown3D?: () => void;
}

const RoomPreviewCard: React.FC<{
  room: RoomPlateDef;
  districtLabel: string;
  districtAccent: string;
  active: boolean;
  onSelect: () => void;
}> = ({room, districtLabel, districtAccent, active, onSelect}) => {
  const [thumbFailed, setThumbFailed] = useState(false);

  return (
    <button
      type="button"
      data-testid={`map-room-card-${room.id}`}
      onClick={onSelect}
      className={`group text-left rounded-xl overflow-hidden border transition-all flex flex-col cursor-pointer focus-visible:outline-2 focus-visible:outline-[#FAF6F0] ${
        active
          ? 'bg-[#2B221C] border-[#E87A3E] ring-1 ring-[#E87A3E]/60'
          : 'bg-[#1D1814] hover:bg-[#26201B] border-[#FAF6F0]/10 hover:border-[#FAF6F0]/28'
      }`}
    >
      <div className="relative w-full aspect-[16/9] overflow-hidden bg-[#26201C]">
        {!thumbFailed && room.url ? (
          <img
            src={room.url}
            alt={room.label}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setThumbFailed(true)}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div
            aria-hidden="true"
            className="w-full h-full"
            style={{
              background: `linear-gradient(135deg, #${(room.orbitPalette?.bg ?? 0xf3eadc).toString(16).padStart(6, '0')} 0%, #${(room.orbitPalette?.floor ?? 0xd4ae84).toString(16).padStart(6, '0')} 100%)`,
            }}
          />
        )}
      </div>
      <div className="px-2.5 py-2 space-y-0.5 min-w-0">
        <div className="flex items-center justify-between gap-1.5">
          <span className="text-xs font-semibold text-[#FAF6F0] truncate">
            {room.label}
          </span>
          {active && (
            <span className="text-[10px] font-medium text-[#E87A3E] shrink-0">Aktif</span>
          )}
        </div>
        <div className="flex items-center gap-1.5 text-[11px] text-[#B8ADA0] truncate">
          <span
            className="w-1.5 h-1.5 rounded-xs shrink-0"
            style={{backgroundColor: districtAccent}}
            aria-hidden="true"
          />
          <span className="truncate">{districtLabel}</span>
        </div>
      </div>
    </button>
  );
};

const PovAuditCard: React.FC<{
  room: RoomPlateDef;
  pov: RoomPovDef;
  active: boolean;
  large?: boolean;
  onSelect: () => void;
}> = ({room, pov, active, large = false, onSelect}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const isRaster = isRasterAssetUrl(pov.url);

  return (
    <button
      type="button"
      data-testid={`grid-pov-${room.id}-${pov.id}`}
      title={`${room.label} — ${pov.shortLabel}: ${pov.description}`}
      onClick={onSelect}
      className={`group text-left rounded-xl overflow-hidden border transition-all flex flex-col cursor-pointer focus-visible:outline-2 focus-visible:outline-[#FAF6F0] ${
        active
          ? 'bg-[#2B221C] border-[#E87A3E] ring-1 ring-[#E87A3E]/70'
          : 'bg-[#1D1814] hover:bg-[#26201B] border-[#FAF6F0]/12 hover:border-[#FAF6F0]/32'
      }`}
    >
      <div className="relative w-full aspect-[16/9] overflow-hidden bg-[#26201C]">
        {!imgFailed && pov.url ? (
          <img
            src={pov.url}
            alt={`${room.label} sudut ${pov.shortLabel} — ${pov.label}`}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div
            aria-hidden="true"
            className="w-full h-full"
            style={{
              background: `linear-gradient(135deg, #${(room.orbitPalette?.bg ?? 0xf3eadc).toString(16).padStart(6, '0')} 0%, #${(room.orbitPalette?.floor ?? 0xd4ae84).toString(16).padStart(6, '0')} 100%)`,
            }}
          />
        )}
        <div className="absolute inset-x-0 top-0 flex items-center justify-between px-2 py-1.5 bg-gradient-to-b from-black/80 via-black/45 to-transparent pointer-events-none">
          <span
            className={`text-[11px] font-bold tracking-tight drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)] ${
              active ? 'text-[#FFC08E]' : 'text-white'
            }`}
          >
            {pov.shortLabel}
          </span>
          <span
            className={`text-[10px] font-mono font-semibold tabular-nums drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)] ${
              isRaster ? 'text-[#FAF6F0]' : 'text-[#FDE68A]'
            }`}
          >
            {isRaster ? 'JPG' : 'SVG'}
          </span>
        </div>
      </div>

      <div className={`${large ? 'px-2.5 py-1.5' : 'px-2.5 py-2'} min-w-0 space-y-0.5`}>
        <div className="flex items-center justify-between gap-2">
          <span className={`${large ? 'text-xs' : 'text-[11px]'} font-semibold text-[#FAF6F0] truncate`}>
            {pov.label}
          </span>
          {active && (
            <span className="text-[10px] font-medium text-[#E87A3E] shrink-0">Dipakai</span>
          )}
        </div>
        {large && (
          <p className="text-[11px] text-[#B8ADA0] leading-tight truncate">
            {pov.description}
          </p>
        )}
      </div>
    </button>
  );
};

export const WorldMapModal: React.FC<WorldMapModalProps> = ({
  open,
  activeRoomPlateId,
  activeRoomPovId = 'front',
  onClose,
  onSelectRoom,
  onOpenTown3D,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const [viewMode, setViewMode] = useState<WorldMapViewMode>('map');
  const [expandedPinId, setExpandedPinId] = useState<string | null>(null);
  const [hoveredPinId, setHoveredPinId] = useState<string | null>(null);
  const [districtFilter, setDistrictFilter] = useState<'all' | WorldDistrictId>('all');
  const [auditFilter, setAuditFilter] = useState<PovAuditFilter>('all');
  const [roomQuery, setRoomQuery] = useState('');
  const [compareRoomId, setCompareRoomId] = useState<RoomPlateId | null>(null);

  useEffect(() => {
    if (!open) return;
    setDistrictFilter('all');
    setAuditFilter('all');
    setRoomQuery('');
    setCompareRoomId(null);
    const currentHome = WORLD_MAP_PINS.find(
      (p) => p.roomIds.length > 1 && p.roomIds.includes(activeRoomPlateId),
    );
    setExpandedPinId(currentHome ? currentHome.id : null);
  }, [open, activeRoomPlateId]);

  const districtLookup = useMemo(() => {
    const map = new Map<WorldDistrictId, {label: string; accentHex: string}>();
    for (const d of WORLD_DISTRICTS) {
      map.set(d.id, {label: d.label, accentHex: d.accentHex});
    }
    return map;
  }, []);

  const filteredDirectoryRooms = useMemo(
    () => filterRoomsForAudit(ROOM_PLATES, districtFilter, roomQuery, 'all', false),
    [districtFilter, roomQuery],
  );

  const districtBaseRooms = useMemo(
    () => filterRoomsForAudit(ROOM_PLATES, districtFilter, roomQuery, 'all', true),
    [districtFilter, roomQuery],
  );

  const filteredAuditRooms = useMemo(
    () => filterRoomsForAudit(ROOM_PLATES, districtFilter, roomQuery, auditFilter, true),
    [districtFilter, roomQuery, auditFilter],
  );

  const auditCounts = useMemo(() => {
    let fullRaster = 0;
    for (const room of districtBaseRooms) {
      if (hasAllRasterPovs(room.id)) fullRaster += 1;
    }
    return {
      total: districtBaseRooms.length,
      fullRaster,
      hasSvg: districtBaseRooms.length - fullRaster,
    };
  }, [districtBaseRooms]);

  const compareRoomIndex = useMemo(
    () => (compareRoomId ? filteredAuditRooms.findIndex((r) => r.id === compareRoomId) : -1),
    [compareRoomId, filteredAuditRooms],
  );

  const compareRoom = compareRoomIndex >= 0 ? filteredAuditRooms[compareRoomIndex] : null;

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (compareRoomId) {
          setCompareRoomId(null);
        } else {
          onClose();
        }
        return;
      }
      if (compareRoomId && filteredAuditRooms.length > 1) {
        if (e.key === 'ArrowRight') {
          e.preventDefault();
          const nextIdx = (compareRoomIndex + 1) % filteredAuditRooms.length;
          setCompareRoomId(filteredAuditRooms[nextIdx].id);
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          const prevIdx = (compareRoomIndex - 1 + filteredAuditRooms.length) % filteredAuditRooms.length;
          setCompareRoomId(filteredAuditRooms[prevIdx].id);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose, compareRoomId, compareRoomIndex, filteredAuditRooms]);

  const activePin = useMemo(
    () => WORLD_MAP_PINS.find((p) => p.roomIds.includes(activeRoomPlateId)) ?? null,
    [activeRoomPlateId],
  );

  const focusedPin: WorldMapPinDef | null = useMemo(() => {
    if (hoveredPinId) {
      return WORLD_MAP_PINS.find((p) => p.id === hoveredPinId) ?? activePin;
    }
    if (expandedPinId) {
      return WORLD_MAP_PINS.find((p) => p.id === expandedPinId) ?? activePin;
    }
    return activePin;
  }, [hoveredPinId, expandedPinId, activePin]);

  const expandedPin = useMemo(
    () => (expandedPinId ? WORLD_MAP_PINS.find((p) => p.id === expandedPinId) ?? null : null),
    [expandedPinId],
  );

  const expandedRooms = useMemo(() => {
    if (!expandedPin) return [];
    return expandedPin.roomIds
      .map((rid) => ROOM_PLATES.find((r) => r.id === rid))
      .filter((r): r is (typeof ROOM_PLATES)[number] => Boolean(r));
  }, [expandedPin]);

  if (!open) return null;

  const handlePinClick = (pin: WorldMapPinDef) => {
    if (pin.roomIds.length === 1) {
      onSelectRoom(pin.roomIds[0], 'front');
      onClose();
    } else {
      setExpandedPinId((cur) => (cur === pin.id ? null : pin.id));
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Peta Kota Halo 2.5D"
      data-testid="world-map-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#120F0D]/[0.90] p-3 sm:p-5"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`w-full ${
          viewMode === 'grid_pov' ? 'max-w-6xl' : 'max-w-5xl'
        } rounded-2xl bg-[#1A1512] border border-[#FAF6F0]/14 shadow-2xl overflow-hidden flex flex-col max-h-[92dvh] transition-[max-width] duration-200`}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-[#FAF6F0]/10 bg-[#181411]">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-lg bg-[#E87A3E] text-[#181411] inline-flex items-center justify-center shrink-0">
              {viewMode === 'grid_pov' ? (
                <LayoutGrid className="w-4 h-4" />
              ) : (
                <MapPin className="w-4 h-4" />
              )}
            </span>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-[#FAF6F0] leading-tight truncate">
                Peta Dunia Kota Halo 2.5D
              </h2>
              <p className="text-xs text-[#B8ADA0] truncate">
                {viewMode === 'grid_pov'
                  ? `${filteredAuditRooms.length} lokasi · ${filteredAuditRooms.length * 4} sudut pandang (Depan, Balik, Samping, Pojok)`
                  : `${ROOM_PLATES.length} panggung interaktif dalam ${WORLD_DISTRICTS.length} distrik · Ketuk bangunan atau buka Grid 4 POV`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* View Mode Segmented Switcher: Peta | Grid 4 POV */}
            <div
              role="group"
              aria-label="Mode tampilan peta dunia"
              className="inline-flex items-center p-0.5 rounded-lg bg-[#241E1A] border border-[#FAF6F0]/12 shrink-0"
            >
              <button
                type="button"
                data-testid="map-view-peta"
                aria-pressed={viewMode === 'map'}
                onClick={() => {
                  setViewMode('map');
                  setCompareRoomId(null);
                }}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  viewMode === 'map'
                    ? 'bg-[#E87A3E] text-[#181411] font-semibold'
                    : 'text-[#C8BEB3] hover:text-[#FAF6F0]'
                }`}
              >
                <MapIcon className="w-3.5 h-3.5" />
                <span>Peta</span>
              </button>
              <button
                type="button"
                data-testid="map-view-grid-pov"
                aria-pressed={viewMode === 'grid_pov'}
                onClick={() => {
                  setViewMode('grid_pov');
                  setCompareRoomId(null);
                }}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  viewMode === 'grid_pov'
                    ? 'bg-[#E87A3E] text-[#181411] font-semibold'
                    : 'text-[#C8BEB3] hover:text-[#FAF6F0]'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>Grid 4 POV</span>
              </button>
            </div>

            {onOpenTown3D && (
              <button
                type="button"
                data-testid="btn-worldmap-open-town3d"
                onClick={() => {
                  onOpenTown3D();
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#76E3A1] hover:bg-[#8BEDB2] text-[#181411] text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
              >
                <Compass className="w-3.5 h-3.5" />
                <span>Jalan 3D</span>
              </button>
            )}

            <label className="relative hidden md:block w-44 lg:w-52 shrink-0">
              <Search className="w-3.5 h-3.5 text-[#9B8F83] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={roomQuery}
                onChange={(e) => setRoomQuery(e.target.value)}
                placeholder="Cari rumah / tempat..."
                aria-label="Cari rumah atau tempat di peta kota"
                data-testid="map-search-input"
                className="w-full pl-8 pr-2.5 py-1.5 rounded-lg bg-[#241E1A] border border-[#FAF6F0]/12 text-xs text-[#FAF6F0] placeholder:text-[#8E8276] focus:outline-none focus:border-[#E87A3E]"
              />
            </label>

            {viewMode === 'map' && (
              <button
                type="button"
                onClick={() => {
                  onSelectRoom('studio_sunlit', 'front');
                  onClose();
                }}
                className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
                  activeRoomPlateId === 'studio_sunlit'
                    ? 'bg-[#FAF6F0] text-[#181411] border-[#FAF6F0]'
                    : 'bg-[#241E1A] hover:bg-[#312923] text-[#E5DBD0] border-[#FAF6F0]/12'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 text-[#E87A3E]" />
                <span>Latar Studio</span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup Peta Kota"
              className="w-8 h-8 rounded-lg bg-[#26201C] hover:bg-[#362E28] text-[#FAF6F0] border border-[#FAF6F0]/12 inline-flex items-center justify-center transition-colors shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* District Highlight Filter Bar (hidden during focused 2x2 comparison so all 4 POV plates fit above the fold) */}
        {!(viewMode === 'grid_pov' && compareRoom) && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 border-b border-[#FAF6F0]/8 bg-[#16120F]">
          <div className="flex items-center gap-1.5 overflow-x-auto studio-scroll">
            <button
              type="button"
              data-testid="map-filter-all"
              onClick={() => {
                setDistrictFilter('all');
                setCompareRoomId(null);
              }}
              className={`px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                districtFilter === 'all'
                  ? 'bg-[#E87A3E] text-[#181411] font-semibold'
                  : 'bg-[#241E1A] text-[#C8BEB3] hover:text-[#FAF6F0]'
              }`}
            >
              Semua ({ROOM_PLATES.length})
            </button>
            {WORLD_DISTRICTS.map((dist) => {
              const count = ROOM_PLATES.filter((r) => r.district === dist.id).length;
              const active = districtFilter === dist.id;
              return (
                <button
                  key={dist.id}
                  type="button"
                  data-testid={`map-filter-${dist.id}`}
                  onClick={() => {
                    setDistrictFilter(dist.id);
                    setCompareRoomId(null);
                    const matchingCluster = WORLD_MAP_PINS.find(
                      (p) => p.district === dist.id && p.roomIds.length > 1,
                    );
                    setExpandedPinId(matchingCluster ? matchingCluster.id : null);
                  }}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#FAF6F0] text-[#181411] font-semibold'
                      : 'bg-[#241E1A] text-[#C8BEB3] hover:text-[#FAF6F0]'
                  }`}
                >
                  <span
                    className="w-2 h-2 rounded-xs shrink-0"
                    style={{backgroundColor: dist.accentHex}}
                    aria-hidden="true"
                  />
                  <span>{dist.label}</span>
                  <span className="font-mono tabular-nums opacity-75">({count})</span>
                </button>
              );
            })}
          </div>

          {/* Audit Quality Filter (shown in Grid 4 POV mode so user can inspect raster vs SVG sets directly) */}
          {viewMode === 'grid_pov' && (
            <div
              role="group"
              aria-label="Filter status ilustrasi POV"
              className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-[#241E1A] border border-[#FAF6F0]/10 shrink-0"
            >
              <button
                type="button"
                data-testid="audit-filter-all"
                onClick={() => {
                  setAuditFilter('all');
                  setCompareRoomId(null);
                }}
                className={`px-2 py-1 rounded-md text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  auditFilter === 'all'
                    ? 'bg-[#FAF6F0] text-[#181411] font-semibold'
                    : 'text-[#B8ADA0] hover:text-[#FAF6F0]'
                }`}
              >
                Semua ({auditCounts.total})
              </button>
              <button
                type="button"
                data-testid="audit-filter-full-raster"
                onClick={() => {
                  setAuditFilter('full_raster');
                  setCompareRoomId(null);
                }}
                className={`px-2 py-1 rounded-md text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  auditFilter === 'full_raster'
                    ? 'bg-[#FAF6F0] text-[#181411] font-semibold'
                    : 'text-[#B8ADA0] hover:text-[#FAF6F0]'
                }`}
              >
                4 JPG ({auditCounts.fullRaster})
              </button>
              <button
                type="button"
                data-testid="audit-filter-has-svg"
                onClick={() => {
                  setAuditFilter('has_svg');
                  setCompareRoomId(null);
                }}
                className={`px-2 py-1 rounded-md text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  auditFilter === 'has_svg'
                    ? 'bg-[#FAF6F0] text-[#181411] font-semibold'
                    : 'text-[#B8ADA0] hover:text-[#FAF6F0]'
                }`}
              >
                Ada SVG ({auditCounts.hasSvg})
              </button>
            </div>
          )}
        </div>
        )}

        {/* BODY: EITHER 2x2 COMPARE INSPECTOR, GRID 4 POV VIEW, OR INTERACTIVE 2.5D MAP */}
        {viewMode === 'grid_pov' ? (
          compareRoom ? (
            /* Large 2x2 Side-by-Side Comparison Sheet for a Single Location */
            <div
              key="compare-2x2"
              data-testid="world-map-compare-2x2"
              className="p-3 sm:p-4 overflow-y-auto studio-scroll space-y-3 flex-1"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#FAF6F0]/10">
                <div className="flex items-center gap-2.5 min-w-0">
                  <button
                    type="button"
                    data-testid="compare-back-to-grid"
                    onClick={() => setCompareRoomId(null)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#241E1A] hover:bg-[#312923] text-xs font-medium text-[#FAF6F0] border border-[#FAF6F0]/12 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Kembali ke Grid</span>
                  </button>
                  <div className="min-w-0">
                    <h3 className="text-sm sm:text-base font-bold text-[#FAF6F0] truncate">
                      {compareRoom.label}
                    </h3>
                    <div className="flex items-center gap-1.5 text-xs text-[#B8ADA0]">
                      <span className="font-mono tabular-nums">
                        {String(compareRoomIndex + 1).padStart(2, '0')} / {filteredAuditRooms.length}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{districtLookup.get(compareRoom.district)?.label ?? compareRoom.district}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {(() => {
                          const jpgCount = countRasterPovs(compareRoom.id);
                          if (jpgCount === 4) return '4 Ilustrasi JPG Penuh';
                          if (jpgCount === 0) return '4 SVG Perspektif';
                          return `${jpgCount} JPG + ${4 - jpgCount} SVG`;
                        })()}
                      </span>
                    </div>
                  </div>
                </div>

                {filteredAuditRooms.length > 1 && (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      data-testid="compare-prev-room"
                      onClick={() => {
                        const prevIdx =
                          (compareRoomIndex - 1 + filteredAuditRooms.length) %
                          filteredAuditRooms.length;
                        setCompareRoomId(filteredAuditRooms[prevIdx].id);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#241E1A] hover:bg-[#312923] text-xs font-medium text-[#FAF6F0] border border-[#FAF6F0]/12 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                      <span>Sebelumnya</span>
                    </button>
                    <button
                      type="button"
                      data-testid="compare-next-room"
                      onClick={() => {
                        const nextIdx = (compareRoomIndex + 1) % filteredAuditRooms.length;
                        setCompareRoomId(filteredAuditRooms[nextIdx].id);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#241E1A] hover:bg-[#312923] text-xs font-medium text-[#FAF6F0] border border-[#FAF6F0]/12 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>Berikutnya</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>

              <div className="max-w-[920px] mx-auto grid grid-cols-1 sm:grid-cols-2 gap-3">
                {getRoomPovs(compareRoom.id).map((pov) => (
                  <PovAuditCard
                    key={pov.id}
                    room={compareRoom}
                    pov={pov}
                    large
                    active={compareRoom.id === activeRoomPlateId && pov.id === activeRoomPovId}
                    onSelect={() => {
                      onSelectRoom(compareRoom.id, pov.id);
                      onClose();
                    }}
                  />
                ))}
              </div>
            </div>
          ) : (
            /* Per-Location 4-POV Audit Grid View */
            <div
              key="grid-pov-list"
              data-testid="world-map-grid-pov"
              className="p-3 sm:p-4 overflow-y-auto studio-scroll space-y-5 flex-1"
            >
              {/* Mobile Search Input inside Grid View */}
              <label className="relative block md:hidden">
                <Search className="w-3.5 h-3.5 text-[#9B8F83] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={roomQuery}
                  onChange={(e) => setRoomQuery(e.target.value)}
                  placeholder="Cari rumah atau tempat..."
                  aria-label="Cari rumah atau tempat"
                  className="w-full pl-8 pr-2.5 py-2 rounded-lg bg-[#241E1A] border border-[#FAF6F0]/12 text-xs text-[#FAF6F0] placeholder:text-[#8E8276] focus:outline-none focus:border-[#E87A3E]"
                />
              </label>

              {filteredAuditRooms.length === 0 ? (
                <p className="text-xs text-[#9B8F83] px-4 py-10 rounded-xl bg-[#16120F] border border-[#FAF6F0]/8 text-center">
                  Tidak ada lokasi yang cocok dengan filter atau pencarian saat ini.
                </p>
              ) : (
                filteredAuditRooms.map((room, idx) => {
                  const dist = districtLookup.get(room.district);
                  const povs = getRoomPovs(room.id);
                  const jpgCount = countRasterPovs(room.id);
                  const isCurrentRoom = room.id === activeRoomPlateId;
                  const assetSummary =
                    jpgCount === 4
                      ? '4 Ilustrasi JPG'
                      : jpgCount === 0
                        ? '4 SVG'
                        : `${jpgCount} JPG + ${4 - jpgCount} SVG`;

                  return (
                    <section
                      key={room.id}
                      data-testid={`grid-location-row-${room.id}`}
                      aria-label={`${room.label} — 4 sudut pandang`}
                      className="pb-5 border-b border-[#FAF6F0]/10 last:border-b-0 last:pb-1 space-y-2.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 min-w-0">
                          <span className="text-xs font-mono tabular-nums text-[#8E8276]">
                            {String(idx + 1).padStart(2, '0')}.
                          </span>
                          <h3 className="text-sm font-bold text-[#FAF6F0]">
                            {room.label}
                          </h3>
                          <span className="text-[#FAF6F0]/25" aria-hidden="true">
                            ·
                          </span>
                          <span className="inline-flex items-center gap-1.5 text-xs text-[#B8ADA0]">
                            <span
                              className="w-1.5 h-1.5 rounded-xs shrink-0"
                              style={{backgroundColor: dist?.accentHex ?? '#E87A3E'}}
                              aria-hidden="true"
                            />
                            <span>{dist?.label ?? room.district}</span>
                          </span>
                          <span className="text-[#FAF6F0]/25" aria-hidden="true">
                            ·
                          </span>
                          <span className="text-xs text-[#9B8F83]">
                            {assetSummary}
                          </span>
                          {isCurrentRoom && (
                            <>
                              <span className="text-[#FAF6F0]/25" aria-hidden="true">
                                ·
                              </span>
                              <span className="text-xs font-medium text-[#E87A3E]">
                                Sedang aktif
                              </span>
                            </>
                          )}
                        </div>

                        <button
                          type="button"
                          data-testid={`compare-room-${room.id}`}
                          onClick={() => setCompareRoomId(room.id)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#241E1A] hover:bg-[#312923] text-xs font-medium text-[#E5DBD0] hover:text-[#FAF6F0] border border-[#FAF6F0]/12 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                        >
                          <Maximize2 className="w-3 h-3 text-[#E87A3E]" />
                          <span>Bandingkan 2×2</span>
                        </button>
                      </div>

                      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
                        {povs.map((pov) => (
                          <PovAuditCard
                            key={pov.id}
                            room={room}
                            pov={pov}
                            active={isCurrentRoom && pov.id === activeRoomPovId}
                            onSelect={() => {
                              onSelectRoom(room.id, pov.id);
                              onClose();
                            }}
                          />
                        ))}
                      </div>
                    </section>
                  );
                })
              )}
            </div>
          )
        ) : (
          /* Illustrated 2.5D Town Map Canvas + Directory */
          <div className="p-3 sm:p-4 overflow-y-auto studio-scroll space-y-3.5">
            <div className="relative w-full aspect-[16/9] max-h-[50dvh] mx-auto rounded-xl overflow-hidden border border-[#FAF6F0]/14 bg-[#C8E4B0] shadow-inner">
              {!imgFailed ? (
                <img
                  src={WORLD_MAP_IMAGE_URL}
                  alt="Peta ilustrasi 2.5D Kota Halo berisi Rumah Halo, Rumah Lainnya, Distrik Kota, Niaga, Rekreasi, dan Wisata & Desa"
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="w-full h-full object-cover select-none pointer-events-none"
                />
              ) : (
                <div
                  aria-hidden="true"
                  className="w-full h-full"
                  style={{
                    background:
                      'linear-gradient(135deg, #d7e9b8 0%, #c6e0a8 52%, #a8dde2 100%)',
                  }}
                />
              )}

              {/* Interactive Landmark Pins */}
              {WORLD_MAP_PINS.map((pin) => {
                const isCurrent = pin.roomIds.includes(activeRoomPlateId);
                const isExpanded = expandedPinId === pin.id;
                const isHomeCluster = pin.roomIds.length > 1;
                const matchesDistrict = districtFilter === 'all' || pin.district === districtFilter;
                return (
                  <button
                    key={pin.id}
                    type="button"
                    data-testid={`map-pin-${pin.id}`}
                    aria-pressed={isCurrent || isExpanded}
                    onClick={() => handlePinClick(pin)}
                    onMouseEnter={() => setHoveredPinId(pin.id)}
                    onMouseLeave={() => setHoveredPinId(null)}
                    onFocus={() => setHoveredPinId(pin.id)}
                    style={{left: `${pin.mapX}%`, top: `${pin.mapY}%`}}
                    className={`group absolute -translate-x-1/2 -translate-y-1/2 inline-flex items-center gap-1.5 px-2 py-1 sm:px-2.5 sm:py-1.5 rounded-lg border-2 text-[11px] sm:text-xs font-bold shadow-lg transition-all hover:scale-105 focus-visible:scale-105 focus-visible:outline-2 focus-visible:outline-[#FAF6F0] whitespace-nowrap cursor-pointer ${
                      isCurrent || isExpanded
                        ? 'bg-[#E87A3E] text-[#181411] border-[#FAF6F0] z-30'
                        : matchesDistrict
                          ? 'bg-[#181411]/[0.94] hover:bg-[#26201C] text-[#FAF6F0] border-[#FAF6F0]/80 z-20'
                          : 'bg-[#181411]/[0.60] hover:bg-[#26201C]/[0.92] text-[#FAF6F0]/65 border-[#FAF6F0]/35 z-10'
                    }`}
                  >
                    <span
                      className="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-xs shrink-0 border border-black/25"
                      style={{
                        backgroundColor: isCurrent || isExpanded ? '#181411' : pin.accentHex,
                      }}
                      aria-hidden="true"
                    />
                    <span>{pin.shortLabel}</span>
                    {isHomeCluster && (
                      <span
                        className={`text-[10px] font-mono tabular-nums font-semibold px-1 rounded ${
                          isCurrent || isExpanded
                            ? 'bg-[#181411]/15 text-[#181411]'
                            : 'bg-[#FAF6F0]/14 text-[#E9DFD3]'
                        }`}
                      >
                        {pin.roomIds.length}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Inline Multi-Room Picker when a Cluster Pin is selected */}
            {expandedPin && expandedRooms.length > 0 && (
              <div
                data-testid="home-interior-picker"
                className="rounded-xl bg-[#221C18] border border-[#E87A3E]/55 p-3 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#FAF6F0]">
                    <Home className="w-3.5 h-3.5 text-[#E87A3E]" />
                    <span>Pilih Lokasi · {expandedPin.label}</span>
                  </div>
                  <span className="text-[11px] text-[#B8ADA0] font-mono tabular-nums">
                    {expandedRooms.length} lokasi tersedia
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {expandedRooms.map((room) => {
                    const isActive = room.id === activeRoomPlateId;
                    return (
                      <button
                        key={room.id}
                        type="button"
                        onClick={() => {
                          onSelectRoom(room.id, 'front');
                          onClose();
                        }}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${
                          isActive
                            ? 'bg-[#E87A3E] text-[#181411] border-[#E87A3E] font-semibold'
                            : 'bg-[#181411] hover:bg-[#2E2621] text-[#FAF6F0] border-[#FAF6F0]/14'
                        }`}
                      >
                        {room.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Contextual Landmark Description Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#14110E] border border-[#FAF6F0]/8 text-xs">
              <div className="inline-flex items-center gap-2 min-w-0">
                <Building2 className="w-3.5 h-3.5 text-[#E87A3E] shrink-0" />
                <span className="font-semibold text-[#FAF6F0] whitespace-nowrap">
                  {focusedPin ? focusedPin.label : 'Kota Halo'}
                </span>
                <span className="text-[#FAF6F0]/25" aria-hidden="true">
                  ·
                </span>
                <span className="text-[#B8ADA0] truncate">
                  {focusedPin
                    ? focusedPin.description
                    : `${ROOM_PLATES.length} panggung 2.5D dengan interior & arsitektur penuh`}
                </span>
              </div>
              <span className="text-[11px] text-[#9B8F83] whitespace-nowrap">
                Tekan Esc untuk kembali ke panggung
              </span>
            </div>

            {/* Visual Location Directory Grid (all 37 town places & houses, filterable) */}
            <div className="space-y-2" data-testid="world-map-directory">
              <div className="flex items-center justify-between gap-2 px-0.5">
                <h3 className="text-xs font-semibold text-[#E5DBD0]">
                  Jelajah Rumah &amp; Tempat ({filteredDirectoryRooms.length})
                </h3>
                <button
                  type="button"
                  onClick={() => setViewMode('grid_pov')}
                  className="text-[11px] font-medium text-[#E87A3E] hover:underline whitespace-nowrap cursor-pointer"
                >
                  Evaluasi semua 4 POV per lokasi →
                </button>
              </div>
              {filteredDirectoryRooms.length === 0 ? (
                <p className="text-xs text-[#9B8F83] px-3 py-4 rounded-xl bg-[#16120F] border border-[#FAF6F0]/8 text-center">
                  Tidak ada lokasi yang cocok dengan pencarian &ldquo;{roomQuery}&rdquo;.
                </p>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
                  {filteredDirectoryRooms.map((room) => {
                    const dist = districtLookup.get(room.district);
                    return (
                      <RoomPreviewCard
                        key={room.id}
                        room={room}
                        districtLabel={dist?.label ?? room.district}
                        districtAccent={dist?.accentHex ?? '#E87A3E'}
                        active={room.id === activeRoomPlateId}
                        onSelect={() => {
                          onSelectRoom(room.id, 'front');
                          onClose();
                        }}
                      />
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
