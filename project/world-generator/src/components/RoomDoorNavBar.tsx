import React, {useMemo} from 'react';
import {DoorOpen, Home, Layers, LogOut} from 'lucide-react';
import {type RoomPlateId} from '../studio/catalog';
import {getRoomBuildingConnections} from '../studio/full3dRoomPortals';
import {
  getHaloHouseZoneForRoom,
  HALO_HOUSE_ROOM_IDS,
  isHaloHouseRoom,
  type HaloHouseCutawayView,
} from '../studio/full3dHaloHouseLayout';

interface RoomDoorNavBarProps {
  roomPlateId: RoomPlateId;
  onExitToTown3D: () => void;
  onSwitchSiblingRoom: (targetRoomId: RoomPlateId) => void;
  haloHouseCutawayView?: HaloHouseCutawayView;
  onChangeHaloHouseCutawayView?: (view: HaloHouseCutawayView) => void;
}

const HOUSE_VIEW_MODES: Array<{id: HaloHouseCutawayView; label: string; title: string}> = [
  {id: 'interior', label: 'Dalam', title: 'Kamera di dalam ruangan terhubung (WASD / klik lantai untuk jalan)'},
  {id: 'floor1', label: 'Denah Lt.1', title: 'Potongan atas Lantai 1 (5 ruangan terhubung & teras taman)'},
  {id: 'floor2', label: 'Denah Lt.2', title: 'Potongan atas Lantai 2 (kamar tidur, mezanin & lubang tangga)'},
  {id: 'exterior', label: 'Bentuk Rumah', title: 'Lihat keseluruhan rumah 2 lantai beserta atap & halaman'},
];

/**
 * Compact, solid-surface storybook door bar shown in Full 3D room mode (top-left below header,
 * zero center occlusion, zero backdrop-filter over WebGL).
 * In Connected Rumah Halo, shows all 7 connected rooms across 2 floors plus dollhouse cutaway views.
 */
export const RoomDoorNavBar: React.FC<RoomDoorNavBarProps> = ({
  roomPlateId,
  onExitToTown3D,
  onSwitchSiblingRoom,
  haloHouseCutawayView = 'interior',
  onChangeHaloHouseCutawayView,
}) => {
  const conn = useMemo(() => getRoomBuildingConnections(roomPlateId), [roomPlateId]);
  const inHaloHouse = isHaloHouseRoom(roomPlateId);

  return (
    <div
      data-testid="room-door-nav-bar"
      className="pointer-events-auto fixed left-3 top-[60px] z-20 flex max-w-[calc(100vw-24px)] flex-wrap items-center gap-1.5 rounded-2xl border border-[#f5d5a7]/40 bg-[#231d19]/[0.94] px-2.5 py-1.5 text-white shadow-[0_10px_28px_rgba(24,18,12,0.42)]"
    >
      <button
        type="button"
        data-testid="btn-room-exit-town3d"
        onClick={onExitToTown3D}
        title={`Keluar dari ${conn.landmark.label} ke Peta Kota 3D`}
        className="flex items-center gap-1.5 rounded-xl bg-[#f59e0b] px-2.5 py-1 text-[11px] font-bold tracking-tight text-[#2b1808] shadow-sm transition-colors hover:bg-[#fbbf24] active:scale-[0.98]"
      >
        <LogOut className="h-3.5 w-3.5 shrink-0" />
        <span>Keluar · Peta 3D</span>
      </button>

      {inHaloHouse ? (
        <>
          <span className="mx-0.5 h-4 w-[1px] bg-white/15" aria-hidden="true" />
          <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Ruangan Rumah Halo Terhubung">
            <span className="hidden items-center gap-1 pr-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#f6d7ab] sm:inline-flex">
              <Home className="h-3 w-3" />
              Rumah Halo:
            </span>
            {HALO_HOUSE_ROOM_IDS.map((rid) => {
              const zone = getHaloHouseZoneForRoom(rid);
              const isActive = rid === roomPlateId;
              return (
                <button
                  key={rid}
                  type="button"
                  data-testid={`btn-room-door-${rid}`}
                  aria-current={isActive ? 'page' : undefined}
                  onClick={() => onSwitchSiblingRoom(rid)}
                  title={`${zone.label} (Lantai ${zone.floor})`}
                  className={
                    isActive
                      ? 'rounded-xl border border-[#fde68a]/70 bg-[#b45309] px-2 py-1 text-[11px] font-bold text-[#fffbeb] shadow-sm'
                      : 'rounded-xl border border-sky-300/35 bg-[#334658] px-2 py-1 text-[11px] font-semibold text-sky-100 transition-colors hover:bg-[#3f5870] hover:text-white active:scale-[0.98]'
                  }
                >
                  <span>{zone.shortLabel}</span>
                  {zone.floor === 2 && (
                    <span className="ml-1 text-[9px] font-bold opacity-80">L2</span>
                  )}
                </button>
              );
            })}
          </div>

          {onChangeHaloHouseCutawayView && (
            <>
              <span className="mx-0.5 h-4 w-[1px] bg-white/15" aria-hidden="true" />
              <div
                className="flex flex-wrap items-center gap-1"
                role="group"
                aria-label="Mode Potongan Rumah 3D"
              >
                <span className="hidden items-center gap-1 pr-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#c8e6c9] md:inline-flex">
                  <Layers className="h-3 w-3" />
                  Tampilan:
                </span>
                {HOUSE_VIEW_MODES.map((m) => {
                  const active = haloHouseCutawayView === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      data-testid={`btn-house-view-${m.id}`}
                      aria-pressed={active}
                      onClick={() => onChangeHaloHouseCutawayView(m.id)}
                      title={m.title}
                      className={
                        active
                          ? 'rounded-xl border border-emerald-300/70 bg-[#1f6b56] px-2 py-1 text-[11px] font-bold text-emerald-50 shadow-sm'
                          : 'rounded-xl border border-white/15 bg-[#322a25] px-2 py-1 text-[11px] font-semibold text-[#e7ddd2] transition-colors hover:bg-[#433831] hover:text-white active:scale-[0.98]'
                      }
                    >
                      {m.label}
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </>
      ) : (
        conn.siblingRooms.length > 0 && (
          <>
            <span className="mx-0.5 h-4 w-[1px] bg-white/15" aria-hidden="true" />
            <div className="flex flex-wrap items-center gap-1">
              <span className="hidden items-center gap-1 pr-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#f6d7ab] sm:inline-flex">
                <DoorOpen className="h-3 w-3" />
                {conn.landmark.shortLabel}:
              </span>
              {conn.siblingRooms.map((sib) => (
                <button
                  key={sib.roomId}
                  type="button"
                  data-testid={`btn-room-door-${sib.roomId}`}
                  onClick={() => onSwitchSiblingRoom(sib.roomId)}
                  title={`Buka pintu ke ${sib.label}`}
                  className="rounded-xl border border-sky-300/35 bg-[#334658] px-2 py-1 text-[11px] font-semibold text-sky-100 transition-colors hover:bg-[#3f5870] hover:text-white active:scale-[0.98]"
                >
                  {sib.shortLabel}
                </button>
              ))}
            </div>
          </>
        )
      )}
    </div>
  );
};
