import React from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Bus,
  Car,
  Compass,
  DoorOpen,
  Eye,
  Footprints,
  Home,
  Layers,
  LogOut,
  MapPin,
  Siren,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {ROOM_PLATES, type RoomPlateId} from '../studio/catalog';
import type {RoomPovId} from '../studio/roomPovs';
import {
  TOWN3D_DINO_PARK_SPOT,
  TOWN3D_FORTRESS_SPOT,
  TOWN3D_HARBOR_MARKET_SPOT,
  TOWN3D_LANDMARKS,
  TOWN3D_STORYBOOK_HOUSE_SPOTS,
  TOWN3D_STORYBOOK_NEIGHBORHOOD_WARPS,
  type StorybookHouseViewMode,
  type TownLandmarkDef,
  type TownStorybookHouseSpot,
} from '../studio/town3dLayout';
import {
  DINO_PLAYGROUND_ATTRACTIONS,
  type DinoAttractionId,
} from '../studio/town3dActivities';
import type {Town3DExplorerState} from '../studio/HaloStageEngine';

interface Town3DHudProps {
  townState: Town3DExplorerState;
  activeCharacterName: string;
  onWalkInput: (moveX: number, moveZ: number, sprint?: boolean) => void;
  onTeleportLandmark: (landmarkId: string) => void;
  onEnterRoom: (roomId: RoomPlateId) => void;
  onEnterStorybookHouse: (houseId: string) => void;
  onExitStorybookHouse: () => void;
  onSetStorybookViewMode: (viewMode: StorybookHouseViewMode) => void;
  onSelectStorybookRoom: (roomId: string) => void;
  onSetStorybookPov: (povId: RoomPovId) => void;
  onChangeCameraView: (view: 'follow' | 'overview') => void;
  onEnterPoliceCar: () => void;
  onEnterFireTruck: () => void;
  onToggleFireSiren: () => void;
  onToggleFireLadder: () => void;
  onTogglePoliceSiren: () => void;
  onHonkVehicleHorn: () => void;
  onEnterCityBus: () => void;
  onToggleBusCameraMode: () => void;
  onTeleportDinoPlayground: () => void;
  onStartDinoAttraction: (attractionId: DinoAttractionId) => void;
  onStopTownActivity: () => void;
}

const STORYBOOK_VIEW_OPTIONS: ReadonlyArray<{id: StorybookHouseViewMode; label: string}> = [
  {id: 'interior', label: 'Dalam'},
  {id: 'floorplan', label: 'Denah'},
  {id: 'exterior', label: 'Bentuk Rumah'},
];

const STORYBOOK_POV_OPTIONS: ReadonlyArray<{id: RoomPovId; label: string}> = [
  {id: 'front', label: 'Depan'},
  {id: 'reverse', label: 'Balik'},
  {id: 'side', label: 'Samping'},
  {id: 'corner', label: 'Pojok'},
];

function getRoomLabel(roomId: RoomPlateId): string {
  return ROOM_PLATES.find((r) => r.id === roomId)?.label ?? roomId;
}

export const Town3DHud: React.FC<Town3DHudProps> = ({
  townState,
  activeCharacterName,
  onWalkInput,
  onTeleportLandmark,
  onEnterRoom,
  onEnterStorybookHouse,
  onExitStorybookHouse,
  onSetStorybookViewMode,
  onSelectStorybookRoom,
  onSetStorybookPov,
  onChangeCameraView,
  onEnterPoliceCar,
  onEnterFireTruck,
  onToggleFireSiren,
  onToggleFireLadder,
  onTogglePoliceSiren,
  onHonkVehicleHorn,
  onEnterCityBus,
  onToggleBusCameraMode,
  onTeleportDinoPlayground,
  onStartDinoAttraction,
  onStopTownActivity,
}) => {
  const nearby: TownLandmarkDef | null = townState.nearbyLandmark;
  const nearbyStoryHouse: TownStorybookHouseSpot | null = townState.nearbyStorybookHouse;
  const activeStoryHouse: TownStorybookHouseSpot | null = townState.activeStorybookHouse;
  const nearbyActivity = townState.nearbyActivity;

  const holdWalk = (dx: number, dz: number) => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.preventDefault();
      onWalkInput(dx, dz, false);
    },
    onPointerUp: () => onWalkInput(0, 0, false),
    onPointerLeave: () => onWalkInput(0, 0, false),
    onPointerCancel: () => onWalkInput(0, 0, false),
  });

  // Active Exhibition Mode HUD: Driving Police Car, Riding City Bus, or Playing in Playground Dino
  if (townState.activityMode === 'police_car' || townState.activityMode === 'fire_truck') {
    return (
      <div
        data-testid="town3d-hud"
        data-activity-mode={townState.activityMode}
        className="fixed bottom-3 left-3 right-3 sm:bottom-4 sm:left-4 sm:right-4 z-20 flex justify-center pointer-events-none"
      >
        <div className="pointer-events-auto w-full max-w-[880px] rounded-xl bg-[#161B26]/[0.94] border border-[#62B0FF]/45 px-3.5 py-2.5 shadow-2xl flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                data-testid="btn-town3d-activity-stop"
                onClick={onStopTownActivity}
                aria-label="Turun dari Mobil Polisi"
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#F2A93B] hover:bg-[#F7B955] text-[#181411] text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Turun Mobil (Esc)</span>
              </button>
              <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[#2A68C8]/30 border border-[#62B0FF]/50 text-[#A8D4FF] text-[11px] font-bold whitespace-nowrap shrink-0">
                <Car className="w-3.5 h-3.5" />
                <span>{townState.activityMode === 'fire_truck' ? 'Mobil Pemadam' : 'Mobil Polisi'}</span>
              </span>
              <span
                data-testid="town3d-district-label"
                className="text-xs font-semibold text-[#FAF6F0] truncate"
              >
                {townState.districtLabel}
              </span>
              <span
                data-testid="town3d-vehicle-speed"
                className="px-2 py-0.5 rounded bg-[#232B3A] text-[#FFE082] text-[11px] font-bold tabular-nums whitespace-nowrap shrink-0"
              >
                {townState.vehicleSpeedKmh} km/j
              </span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
              <button
                type="button"
                data-testid="btn-town3d-police-siren"
                aria-pressed={(townState.activityMode === 'fire_truck' ? townState.fireSirenOn : townState.policeSirenOn)}
                onClick={townState.activityMode === 'fire_truck' ? onToggleFireSiren : onTogglePoliceSiren}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                  (townState.activityMode === 'fire_truck' ? townState.fireSirenOn : townState.policeSirenOn)
                    ? 'bg-[#E5484D] hover:bg-[#F05A5F] text-white border border-[#FF9B9E]/60'
                    : 'bg-[#262F40] hover:bg-[#333F56] text-[#D7E3F4] border border-[#FAF6F0]/14'
                }`}
              >
                {(townState.activityMode === 'fire_truck' ? townState.fireSirenOn : townState.policeSirenOn) ? (
                  <Siren className="w-3.5 h-3.5" />
                ) : (
                  <VolumeX className="w-3.5 h-3.5" />
                )}
                <span>{(townState.activityMode === 'fire_truck' ? townState.fireSirenOn : townState.policeSirenOn) ? 'Sirine: NYALA' : 'Sirine: MATI'}</span>
              </button>
              <button
                type="button"
                data-testid="btn-town3d-horn"
                onClick={onHonkVehicleHorn}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#2B374E] hover:bg-[#3A4A68] text-[#FAF6F0] border border-[#FAF6F0]/16 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5" />
                <span>Klakson (H)</span>
              </button>
              {townState.activityMode === 'fire_truck' && (
                <button type="button" onClick={onToggleFireLadder} aria-pressed={townState.fireLadderSpin}
                  className="px-3 py-1.5 rounded-lg bg-[#3B2E16] text-[#FFE596] text-xs font-bold">
                  Tangga {townState.fireLadderSpin ? 'NYALA' : 'MATI'}
                </button>
              )}
              <div
                role="group"
                aria-label={townState.activityMode === 'fire_truck' ? 'Setir Mobil Pemadam' : 'Setir Mobil Polisi'}
                className="inline-flex items-center gap-1"
              >
                <button
                  type="button"
                  aria-label="Belok kiri"
                  data-testid="btn-town3d-walk-left"
                  {...holdWalk(-1, 0)}
                  className="w-7 h-7 rounded-md bg-[#232B3A] hover:bg-[#323D52] active:bg-[#4FA3F7] active:text-[#181411] border border-[#FAF6F0]/14 text-[#FAF6F0] inline-flex items-center justify-center transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  aria-label="Gas maju"
                  data-testid="btn-town3d-walk-up"
                  {...holdWalk(0, 1)}
                  className="w-7 h-7 rounded-md bg-[#232B3A] hover:bg-[#323D52] active:bg-[#4FA3F7] active:text-[#181411] border border-[#FAF6F0]/14 text-[#FAF6F0] inline-flex items-center justify-center transition-colors"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  aria-label="Mundur atau rem"
                  data-testid="btn-town3d-walk-down"
                  {...holdWalk(0, -1)}
                  className="w-7 h-7 rounded-md bg-[#232B3A] hover:bg-[#323D52] active:bg-[#4FA3F7] active:text-[#181411] border border-[#FAF6F0]/14 text-[#FAF6F0] inline-flex items-center justify-center transition-colors"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  aria-label="Belok kanan"
                  data-testid="btn-town3d-walk-right"
                  {...holdWalk(1, 0)}
                  className="w-7 h-7 rounded-md bg-[#232B3A] hover:bg-[#323D52] active:bg-[#4FA3F7] active:text-[#181411] border border-[#FAF6F0]/14 text-[#FAF6F0] inline-flex items-center justify-center transition-colors"
                >
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
          <div className="flex items-center justify-between gap-2 text-[11px] text-[#B9C6D8] flex-wrap">
            <span>
              Kemudikan dengan WASD / Panah · Shift untuk ngebut · H klakson · Esc turun mobil
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                data-testid="btn-town3d-exh-bus"
                onClick={onEnterCityBus}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#273245] hover:bg-[#34435C] text-[#FFE082] text-[11px] font-semibold cursor-pointer"
              >
                <Bus className="w-3 h-3" />
                <span>Pindah Naik Bis</span>
              </button>
              <button
                type="button"
                data-testid="btn-town3d-exh-dino"
                onClick={onTeleportDinoPlayground}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#1F332B] hover:bg-[#2A453A] text-[#9BF0BD] text-[11px] font-semibold cursor-pointer"
              >
                <Sparkles className="w-3 h-3" />
                <span>Playground Dino</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (townState.activityMode === 'city_bus') {
    return (
      <div
        data-testid="town3d-hud"
        data-activity-mode="city_bus"
        className="fixed bottom-3 left-3 right-3 sm:bottom-4 sm:left-4 sm:right-4 z-20 flex justify-center pointer-events-none"
      >
        <div className="pointer-events-auto w-full max-w-[860px] rounded-xl bg-[#1A2029]/[0.94] border border-[#F7CE5B]/50 px-3.5 py-2.5 shadow-2xl flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              data-testid="btn-town3d-activity-stop"
              onClick={onStopTownActivity}
              aria-label="Turun dari Bis Kota"
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#F2A93B] hover:bg-[#F7B955] text-[#181411] text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Turun Bis (Esc)</span>
            </button>
            <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[#F7CE5B]/20 border border-[#F7CE5B]/45 text-[#FFE596] text-[11px] font-bold whitespace-nowrap shrink-0">
              <Bus className="w-3.5 h-3.5" />
              <span>Bis Kota Halo</span>
            </span>
            <span
              data-testid="town3d-district-label"
              className="text-xs font-semibold text-[#FAF6F0] truncate"
            >
              {activeCharacterName} sedang berkeliling · {townState.vehicleSpeedKmh} km/j
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
            <button
              type="button"
              data-testid="btn-town3d-bus-camera"
              onClick={onToggleBusCameraMode}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#2B3748] hover:bg-[#39485E] text-[#FAF6F0] border border-[#FAF6F0]/16 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>{townState.busCameraMode === 'chase' ? 'Kamera: Luar' : 'Kamera: Penumpang'}</span>
            </button>
            <button
              type="button"
              data-testid="btn-town3d-horn"
              onClick={onHonkVehicleHorn}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#2B3748] hover:bg-[#39485E] text-[#FFE596] border border-[#F7CE5B]/30 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span>Klakson Bis (H)</span>
            </button>
            <button
              type="button"
              data-testid="btn-town3d-exh-police"
              onClick={onEnterPoliceCar}
              className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg bg-[#20334F] hover:bg-[#2A4266] text-[#A8D4FF] text-xs font-semibold whitespace-nowrap cursor-pointer"
            >
              <Car className="w-3.5 h-3.5" />
              <span>Mobil Polisi</span>
            </button>
            <button
              type="button"
              data-testid="btn-town3d-exh-dino"
              onClick={onTeleportDinoPlayground}
              className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg bg-[#1F332B] hover:bg-[#2A453A] text-[#9BF0BD] text-xs font-semibold whitespace-nowrap cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Playground Dino</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (townState.activityMode === 'dino_play') {
    return (
      <div
        data-testid="town3d-hud"
        data-activity-mode="dino_play"
        className="fixed bottom-3 left-3 right-3 sm:bottom-4 sm:left-4 sm:right-4 z-20 flex justify-center pointer-events-none"
      >
        <div className="pointer-events-auto w-full max-w-[860px] rounded-xl bg-[#18221D]/[0.94] border border-[#5FD3A2]/50 px-3.5 py-2.5 shadow-2xl flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              data-testid="btn-town3d-activity-stop"
              onClick={onStopTownActivity}
              aria-label="Selesai bermain wahana dan jalan lagi"
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#F2A93B] hover:bg-[#F7B955] text-[#181411] text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Selesai Main (Esc)</span>
            </button>
            <span
              data-testid="town3d-district-label"
              className="text-xs font-bold text-[#9BF0BD] truncate"
            >
              {townState.districtLabel}
            </span>
          </div>

          <div
            role="group"
            aria-label="Pilih wahana Playground Dino"
            className="flex items-center gap-1.5 flex-wrap"
          >
            {DINO_PLAYGROUND_ATTRACTIONS.map((attr) => {
              const active = townState.activeDinoAttractionId === attr.id;
              return (
                <button
                  key={attr.id}
                  type="button"
                  data-testid={`btn-town3d-dino-attr-${attr.id}`}
                  aria-pressed={active}
                  onClick={() => onStartDinoAttraction(attr.id)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#5FD3A2] text-[#14201A] font-bold'
                      : 'bg-[#23322A] hover:bg-[#2F4439] text-[#DCF7E9] border border-[#FAF6F0]/14'
                  }`}
                >
                  {attr.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  if (activeStoryHouse) {
    return (
      <>
        {/* Top Rumah-Halo-Style Interior Room, View Mode (Dalam / Denah / Bentuk Rumah) & 4-POV Bar */}
        <div
          data-testid="town3d-interior-bar"
          className="fixed top-[58px] left-3 right-3 sm:left-4 sm:right-auto z-20 pointer-events-none"
        >
          <div className="pointer-events-auto inline-flex flex-col gap-1.5 max-w-[calc(100vw-1.5rem)] rounded-2xl bg-[#181411]/[0.93] border border-[#FAF6F0]/15 px-3 py-2 shadow-xl">
            {/* Row 1: Keluar · Peta 3D + House Name + Individual Real Rooms */}
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                data-testid="btn-storybook-exit"
                onClick={onExitStorybookHouse}
                aria-label={`Keluar dari ${activeStoryHouse.label} ke Peta 3D`}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#F2A93B] hover:bg-[#F7B955] text-[#181411] text-xs font-bold whitespace-nowrap transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Keluar · Peta 3D</span>
              </button>
              <span className="h-4 w-px bg-[#FAF6F0]/18 mx-0.5 hidden sm:inline-block" />
              <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wide text-[#D9CEBE] whitespace-nowrap">
                <Home className="w-3.5 h-3.5" style={{color: activeStoryHouse.accentHex}} />
                <span>{activeStoryHouse.label}:</span>
              </span>
              {townState.activeStorybookRooms.map((room) => {
                const isActive = townState.activeStorybookRoomId === room.id;
                return (
                  <button
                    key={room.id}
                    type="button"
                    data-testid={`btn-storybook-room-${room.id}`}
                    aria-pressed={isActive}
                    onClick={() => onSelectStorybookRoom(room.id)}
                    className={`px-2.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[#D9722E] text-[#FAF6F0] shadow-sm'
                        : 'bg-[#2C3A4A]/85 hover:bg-[#3A4D62] text-[#E6EFF8] border border-[#FAF6F0]/12'
                    }`}
                  >
                    {room.label}
                  </button>
                );
              })}
            </div>

            {/* Row 2: TAMPILAN (Dalam / Denah / Bentuk Rumah) + POV (Depan / Balik / Samping / Pojok) */}
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wide text-[#B8ADA0] whitespace-nowrap">
                <Layers className="w-3 h-3" />
                <span>TAMPILAN:</span>
              </span>
              {STORYBOOK_VIEW_OPTIONS.map((opt) => {
                const isActive = townState.activeStorybookViewMode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    data-testid={`btn-storybook-view-${opt.id}`}
                    aria-pressed={isActive}
                    onClick={() => onSetStorybookViewMode(opt.id)}
                    className={`px-2.5 py-0.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[#1D7F5F] text-[#FAF6F0] border border-[#6FE3B5]/50'
                        : 'bg-[#2A231E] hover:bg-[#3A3029] text-[#DDD3C7] border border-[#FAF6F0]/12'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}

              <span className="h-3.5 w-px bg-[#FAF6F0]/18 mx-1 hidden sm:inline-block" />
              <span className="text-[11px] font-bold uppercase tracking-wide text-[#B8ADA0] whitespace-nowrap">
                POV:
              </span>
              {STORYBOOK_POV_OPTIONS.map((pov) => {
                const isActive =
                  townState.activeStorybookViewMode === 'interior' &&
                  townState.activeStorybookPovId === pov.id;
                return (
                  <button
                    key={pov.id}
                    type="button"
                    data-testid={`btn-storybook-pov-${pov.id}`}
                    aria-pressed={isActive}
                    onClick={() => onSetStorybookPov(pov.id)}
                    className={`px-2.5 py-0.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[#E87A3E] text-[#181411]'
                        : 'bg-[#2A231E] hover:bg-[#3A3029] text-[#DDD3C7] border border-[#FAF6F0]/12'
                    }`}
                  >
                    {pov.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Minimal Slim Bottom Walk Dock — leaves the roomy 3D interior viewport wide open! */}
        <div
          data-testid="town3d-hud"
          className="fixed bottom-3 left-3 right-3 sm:bottom-4 sm:left-4 sm:right-4 z-20 flex justify-center pointer-events-none"
        >
          <div className="pointer-events-auto rounded-xl bg-[#181411]/[0.90] border border-[#FAF6F0]/14 px-3 py-1.5 shadow-xl flex items-center gap-3 flex-wrap sm:flex-nowrap justify-between max-w-[780px] w-full">
            <div className="flex items-center gap-2 min-w-0">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#76E3A1]/18 border border-[#76E3A1]/40 text-[#9BF0BD] text-[11px] font-semibold whitespace-nowrap shrink-0">
                <Footprints className="w-3 h-3" />
                <span>Dalam Rumah 3D</span>
              </span>
              <span
                data-testid="town3d-district-label"
                className="text-xs font-semibold text-[#FAF6F0] truncate"
              >
                {townState.districtLabel}
              </span>
              <span className="hidden md:inline text-[11px] text-[#B8ADA0] truncate">
                · {activeCharacterName}: W/S jalan · A/D putar kamera kiri/kanan · Esc keluar
              </span>
            </div>
            <div
              role="group"
              aria-label="Tombol arah jalan karakter"
              className="inline-flex items-center gap-1 shrink-0"
            >
              <button
                type="button"
                aria-label="Jalan ke kiri"
                data-testid="btn-town3d-walk-left"
                {...holdWalk(-1, 0)}
                className="w-7 h-7 rounded-md bg-[#26201C] hover:bg-[#382F29] active:bg-[#E87A3E] active:text-[#181411] border border-[#FAF6F0]/14 text-[#FAF6F0] inline-flex items-center justify-center transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                aria-label="Jalan maju"
                data-testid="btn-town3d-walk-up"
                {...holdWalk(0, 1)}
                className="w-7 h-7 rounded-md bg-[#26201C] hover:bg-[#382F29] active:bg-[#E87A3E] active:text-[#181411] border border-[#FAF6F0]/14 text-[#FAF6F0] inline-flex items-center justify-center transition-colors"
              >
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                aria-label="Jalan mundur"
                data-testid="btn-town3d-walk-down"
                {...holdWalk(0, -1)}
                className="w-7 h-7 rounded-md bg-[#26201C] hover:bg-[#382F29] active:bg-[#E87A3E] active:text-[#181411] border border-[#FAF6F0]/14 text-[#FAF6F0] inline-flex items-center justify-center transition-colors"
              >
                <ArrowDown className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                aria-label="Jalan ke kanan"
                data-testid="btn-town3d-walk-right"
                {...holdWalk(1, 0)}
                className="w-7 h-7 rounded-md bg-[#26201C] hover:bg-[#382F29] active:bg-[#E87A3E] active:text-[#181411] border border-[#FAF6F0]/14 text-[#FAF6F0] inline-flex items-center justify-center transition-colors"
              >
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </>
    );
  }

  return (
    <div
      data-testid="town3d-hud"
      data-activity-mode={townState.activityMode}
      className="fixed bottom-3 left-3 right-3 sm:bottom-4 sm:left-4 sm:right-4 z-20 flex flex-col items-center gap-2 pointer-events-none"
    >
      {/* Contextual Interactive Exhibition Activity Prompt (Police Car, City Bus, or Dino Ride) */}
      {nearbyActivity && (
        <div
          data-testid="town3d-activity-prompt"
          className="pointer-events-auto w-full max-w-xl rounded-xl bg-[#181411]/[0.94] border border-[#76E3A1]/55 px-3.5 py-2.5 shadow-xl flex items-center justify-between gap-3"
        >
          <div className="min-w-0 flex items-center gap-2.5">
            <span
              className="w-8 h-8 rounded-lg inline-flex items-center justify-center shrink-0 text-[#181411]"
              style={{backgroundColor: nearbyActivity.accentHex}}
            >
              {nearbyActivity.kind === 'police_car' ? (
                <Car className="w-4 h-4" />
              ) : nearbyActivity.kind === 'city_bus' ? (
                <Bus className="w-4 h-4" />
              ) : (
                <Sparkles className="w-4 h-4" />
              )}
            </span>
            <div className="min-w-0">
              <div className="text-xs sm:text-sm font-bold text-[#FAF6F0] truncate">
                {nearbyActivity.label}
              </div>
              <div className="text-[11px] text-[#C8BEB3] truncate">
                {nearbyActivity.kind === 'police_car'
                  ? 'Kemudikan Mobil Polisi keliling kota dengan suara sirine!'
                  : nearbyActivity.kind === 'city_bus'
                    ? 'Naik ke dek wisata Bis Kota Halo & keliling jalan utama!'
                    : 'Klik atau tekan E untuk langsung bermain di wahana 3D ini'}
              </div>
            </div>
          </div>
          <button
            type="button"
            data-testid="btn-town3d-activity-primary"
            onClick={() => {
              if (nearbyActivity.kind === 'fire_truck') {
                onEnterFireTruck();
              } else if (nearbyActivity.kind === 'police_car') {
                onEnterPoliceCar();
              } else if (nearbyActivity.kind === 'city_bus') {
                onEnterCityBus();
              } else {
                onStartDinoAttraction(nearbyActivity.id as DinoAttractionId);
              }
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#5FD3A2] hover:bg-[#77E2B5] text-[#14201A] text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            <span>{nearbyActivity.actionLabel}</span>
          </button>
        </div>
      )}

      {/* Quick Dino Playground Attraction Bar whenever Popo walks inside Playground Dino */}
      {townState.inDinoPlayground && !nearbyActivity && (
        <div
          data-testid="town3d-dino-playground-bar"
          className="pointer-events-auto w-full max-w-2xl rounded-xl bg-[#16231D]/[0.94] border border-[#5FD3A2]/50 px-3 py-2 shadow-xl flex items-center justify-between gap-2 flex-wrap"
        >
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#9BF0BD] whitespace-nowrap">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Main di Playground Dino:</span>
          </span>
          <div className="flex items-center gap-1.5 flex-wrap">
            {DINO_PLAYGROUND_ATTRACTIONS.map((attr) => (
              <button
                key={attr.id}
                type="button"
                data-testid={`btn-town3d-dino-attr-${attr.id}`}
                onClick={() => onStartDinoAttraction(attr.id)}
                className="px-2.5 py-1 rounded-lg bg-[#23382E] hover:bg-[#5FD3A2] hover:text-[#14201A] text-[#E6F9EE] border border-[#5FD3A2]/35 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer"
              >
                {attr.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Contextual Building Entrance Card — appears when walking near a landmark doorway */}
      {!nearbyActivity && nearby && (
        <div
          data-testid="town3d-entrance-prompt"
          className="pointer-events-auto w-full max-w-xl rounded-xl bg-[#181411]/[0.94] border border-[#FFE082]/45 px-3.5 py-2.5 shadow-xl flex flex-col gap-2"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0 flex items-center gap-2.5">
              <span
                className="w-8 h-8 rounded-lg inline-flex items-center justify-center shrink-0 text-[#181411]"
                style={{backgroundColor: nearby.accentHex}}
              >
                <DoorOpen className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <div className="text-xs sm:text-sm font-bold text-[#FAF6F0] truncate">
                  {nearby.label}
                </div>
                <div className="text-[11px] text-[#C8BEB3] truncate">
                  {nearby.roomIds.length > 1
                    ? `${nearby.roomIds.length} ruangan interior Full 3D siap dimasuki`
                    : `Masuk ke interior Full 3D ${getRoomLabel(nearby.roomIds[0])}`}
                </div>
              </div>
            </div>
            <button
              type="button"
              data-testid="btn-town3d-enter-primary"
              onClick={() => onEnterRoom(nearby.roomIds[0])}
              aria-label={`Masuk ke ${nearby.label}`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#E87A3E] hover:bg-[#F08950] text-[#181411] text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <DoorOpen className="w-3.5 h-3.5" />
              <span>Masuk (E)</span>
            </button>
          </div>

          {nearby.roomIds.length > 1 && (
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
              {nearby.roomIds.map((rid) => (
                <button
                  key={rid}
                  type="button"
                  data-testid={`btn-town3d-enter-room-${rid}`}
                  onClick={() => onEnterRoom(rid)}
                  className="px-2.5 py-1 rounded-md bg-[#26201C] hover:bg-[#352C26] border border-[#FAF6F0]/14 text-[11px] font-medium text-[#FAF6F0] whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                >
                  {getRoomLabel(rid)}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Contextual Entrance Card for any of the 15 Enterable 3D Storybook GLB Neighbor Houses */}
      {!nearby && nearbyStoryHouse && (
        <div
          data-testid="town3d-entrance-prompt"
          className="pointer-events-auto w-full max-w-xl rounded-xl bg-[#181411]/[0.94] border border-[#A6E27E]/55 px-3.5 py-2.5 shadow-xl flex items-center justify-between gap-3"
        >
          <div className="min-w-0 flex items-center gap-2.5">
            <span
              className="w-8 h-8 rounded-lg inline-flex items-center justify-center shrink-0 text-[#181411]"
              style={{backgroundColor: nearbyStoryHouse.accentHex}}
            >
              <DoorOpen className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <div className="text-xs sm:text-sm font-bold text-[#FAF6F0] truncate">
                {nearbyStoryHouse.label}
              </div>
              <div className="text-[11px] text-[#C8BEB3] truncate">
                Masuk ke ruangan 3D skala penuh ala Rumah Halo (Dalam, Denah &amp; 4 POV)
              </div>
            </div>
          </div>
          <button
            type="button"
            data-testid="btn-town3d-enter-primary"
            onClick={() => onEnterStorybookHouse(nearbyStoryHouse.id)}
            aria-label={`Masuk ke ${nearbyStoryHouse.label}`}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#A6E27E] hover:bg-[#B8ED95] text-[#181411] text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            <DoorOpen className="w-3.5 h-3.5" />
            <span>Masuk Rumah (E)</span>
          </button>
        </div>
      )}

      {/* Unified Compact Bottom Town Exploration Dock */}
      <div className="pointer-events-auto w-full max-w-[960px] rounded-xl bg-[#181411]/[0.92] border border-[#FAF6F0]/14 px-3 py-2 shadow-2xl flex flex-col gap-2">
        {/* Row 1: Current District + Walk Controls Hint + Camera View + Touch Walk Pad */}
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2 min-w-0">
            <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[#76E3A1]/18 border border-[#76E3A1]/40 text-[#9BF0BD] text-[11px] font-semibold whitespace-nowrap shrink-0">
              <Footprints className="w-3 h-3" />
              <span>Jalan 3D</span>
            </span>
            <span
              data-testid="town3d-district-label"
              className="text-xs font-semibold text-[#FAF6F0] truncate"
            >
              {townState.districtLabel}
            </span>
            <span className="hidden md:inline text-[11px] text-[#B8ADA0] truncate">
              · {activeCharacterName}: W/S jalan · A/D atau Panah kiri/kanan putar kamera otomatis
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Follow vs Bird's-Eye Overview Camera Toggle */}
            <div
              role="group"
              aria-label="Sudut kamera Peta Kota 3D"
              className="inline-flex items-center p-0.5 rounded-lg bg-[#241E1A] border border-[#FAF6F0]/12"
            >
              <button
                type="button"
                data-testid="btn-town3d-cam-follow"
                aria-pressed={townState.cameraView === 'follow'}
                onClick={() => onChangeCameraView('follow')}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                  townState.cameraView === 'follow'
                    ? 'bg-[#76E3A1] text-[#181411]'
                    : 'text-[#C8BEB3] hover:text-[#FAF6F0]'
                }`}
              >
                <Compass className="w-3 h-3" />
                <span>Ikuti</span>
              </button>
              <button
                type="button"
                data-testid="btn-town3d-cam-overview"
                aria-pressed={townState.cameraView === 'overview'}
                onClick={() => onChangeCameraView('overview')}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                  townState.cameraView === 'overview'
                    ? 'bg-[#76E3A1] text-[#181411]'
                    : 'text-[#C8BEB3] hover:text-[#FAF6F0]'
                }`}
              >
                <Eye className="w-3 h-3" />
                <span>Tinjau Atas</span>
              </button>
            </div>

            {/* Compact On-Screen Walk Pad (Works on Touch & Mouse) */}
            <div
              role="group"
              aria-label="Tombol arah jalan karakter"
              className="inline-flex items-center gap-1"
            >
              <button
                type="button"
                aria-label="Jalan ke kiri"
                data-testid="btn-town3d-walk-left"
                {...holdWalk(-1, 0)}
                className="w-7 h-7 rounded-md bg-[#26201C] hover:bg-[#382F29] active:bg-[#E87A3E] active:text-[#181411] border border-[#FAF6F0]/14 text-[#FAF6F0] inline-flex items-center justify-center transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                aria-label="Jalan maju"
                data-testid="btn-town3d-walk-up"
                {...holdWalk(0, 1)}
                className="w-7 h-7 rounded-md bg-[#26201C] hover:bg-[#382F29] active:bg-[#E87A3E] active:text-[#181411] border border-[#FAF6F0]/14 text-[#FAF6F0] inline-flex items-center justify-center transition-colors"
              >
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                aria-label="Jalan mundur"
                data-testid="btn-town3d-walk-down"
                {...holdWalk(0, -1)}
                className="w-7 h-7 rounded-md bg-[#26201C] hover:bg-[#382F29] active:bg-[#E87A3E] active:text-[#181411] border border-[#FAF6F0]/14 text-[#FAF6F0] inline-flex items-center justify-center transition-colors"
              >
                <ArrowDown className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                aria-label="Jalan ke kanan"
                data-testid="btn-town3d-walk-right"
                {...holdWalk(1, 0)}
                className="w-7 h-7 rounded-md bg-[#26201C] hover:bg-[#382F29] active:bg-[#E87A3E] active:text-[#181411] border border-[#FAF6F0]/14 text-[#FAF6F0] inline-flex items-center justify-center transition-colors"
              >
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Row 2: Eksibisi Seru (Mobil Polisi, Naik Bis, Playground Dino) + Quick-Warp District Strip */}
        <div
          role="navigation"
          aria-label="Eksibisi dan tujuan cepat di Kota Halo 3D"
          className="town-icon-grid"
        >
          <button
            type="button"
            title="Mobil Polisi" aria-label="Mobil Polisi"
            data-testid="btn-town3d-exh-police"
            onClick={onEnterPoliceCar}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border bg-[#1B3354] hover:bg-[#254572] text-[#B8DEFF] border-[#4FA3F7]/55 text-[11px] font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            <Car className="w-3.5 h-3.5 shrink-0" />
            <span>Mobil Polisi</span>
          </button>
          <button type="button" title="Mobil Pemadam" aria-label="Mobil Pemadam" data-testid="btn-town3d-exh-fire" onClick={onEnterFireTruck}
            className="inline-flex items-center justify-center px-2.5 py-1 rounded-md border bg-[#54251B] text-[#FFD1B8] border-[#E45C43]/55 text-[11px] font-bold whitespace-nowrap shrink-0">
            <Siren className="w-4 h-4" /><span>Mobil Pemadam</span>
          </button>
          <button
            type="button"
            title="Naik Bis" aria-label="Naik Bis"
            data-testid="btn-town3d-exh-bus"
            onClick={onEnterCityBus}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border bg-[#3B2E16] hover:bg-[#4F3D1C] text-[#FFE596] border-[#F7CE5B]/55 text-[11px] font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            <Bus className="w-3.5 h-3.5 shrink-0" />
            <span>Naik Bis</span>
          </button>
          <button
            type="button"
            title="Playground Dino" aria-label="Playground Dino"
            data-testid="btn-town3d-exh-dino"
            onClick={onTeleportDinoPlayground}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[11px] font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              townState.inDinoPlayground
                ? 'bg-[#5FD3A2] text-[#14201A] border-[#5FD3A2]'
                : 'bg-[#173327] hover:bg-[#204736] text-[#A8F5CF] border-[#5FD3A2]/55'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
            <span>Playground Dino</span>
          </button>
          
          {TOWN3D_LANDMARKS.filter((lm) => lm.id === 'pin_home').map((lm) => {
            const isNear = nearby?.id === lm.id;
            return (
              <button title={lm.shortLabel} aria-label={lm.shortLabel}
                key={lm.id}
                type="button"
                data-testid={`town3d-warp-${lm.id}`}
                onClick={() => onTeleportLandmark(lm.id)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  isNear
                    ? 'bg-[#E87A3E] text-[#181411] border-[#E87A3E]'
                    : 'bg-[#2E2018] hover:bg-[#3D2A20] text-[#FFD8B8] border-[#E87A3E]/45'
                }`}
              >
                <Home className="w-3 h-3 shrink-0" />
                <span>{lm.shortLabel}</span>
              </button>
            );
          })}
          {TOWN3D_STORYBOOK_NEIGHBORHOOD_WARPS.map((warp) => {
            const isActive = townState.districtLabel.includes(warp.shortLabel);
            return (
              <button title={warp.shortLabel} aria-label={warp.shortLabel}
                key={warp.id}
                type="button"
                data-testid={`town3d-warp-${warp.id}`}
                onClick={() => onTeleportLandmark(warp.id)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#A6E27E] text-[#181411] border-[#A6E27E]'
                    : 'bg-[#1F2C1E] hover:bg-[#2A3B28] text-[#D7F5C1] border-[#A6E27E]/40'
                }`}
              >
                <MapPin className="w-3 h-3 shrink-0" />
                <span>{warp.shortLabel}</span>
              </button>
            );
          })}
          {TOWN3D_STORYBOOK_HOUSE_SPOTS.map((house) => {
            const isActive =
              nearbyStoryHouse?.id === house.id ||
              townState.districtLabel.includes(house.label);
            return (
              <button title={house.shortLabel} aria-label={house.shortLabel}
                key={house.id}
                type="button"
                data-testid={`town3d-warp-${house.id}`}
                onClick={() => onTeleportLandmark(house.id)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#A6E27E] text-[#181411] border-[#A6E27E] font-semibold'
                    : 'bg-[#23221C] hover:bg-[#312E25] text-[#ECE4D4] border-[#FAF6F0]/12'
                }`}
              >
                <Home className="w-3 h-3 shrink-0" />
                <span>{house.shortLabel}</span>
              </button>
            );
          })}
          <button title={TOWN3D_HARBOR_MARKET_SPOT.shortLabel} aria-label={TOWN3D_HARBOR_MARKET_SPOT.shortLabel}
            type="button"
            data-testid={`town3d-warp-${TOWN3D_HARBOR_MARKET_SPOT.id}`}
            onClick={() => onTeleportLandmark(TOWN3D_HARBOR_MARKET_SPOT.id)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              townState.districtLabel.includes('Pelabuhan Senja')
                ? 'bg-[#E87A3E] text-[#181411] border-[#E87A3E]'
                : 'bg-[#2C211A] hover:bg-[#3A2B22] text-[#FFE0A3] border-[#E87A3E]/40'
            }`}
          >
            <MapPin className="w-3 h-3 shrink-0" />
            <span>{TOWN3D_HARBOR_MARKET_SPOT.shortLabel}</span>
          </button>
          <button title={TOWN3D_DINO_PARK_SPOT.shortLabel} aria-label={TOWN3D_DINO_PARK_SPOT.shortLabel}
            type="button"
            data-testid={`town3d-warp-${TOWN3D_DINO_PARK_SPOT.id}`}
            onClick={() => onTeleportLandmark(TOWN3D_DINO_PARK_SPOT.id)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              townState.districtLabel.includes('Taman Dino')
                ? 'bg-[#5FD3A2] text-[#181411] border-[#5FD3A2]'
                : 'bg-[#192B25] hover:bg-[#233B33] text-[#BDF5DC] border-[#5FD3A2]/40'
            }`}
          >
            <MapPin className="w-3 h-3 shrink-0" />
            <span>{TOWN3D_DINO_PARK_SPOT.shortLabel}</span>
          </button>
          <button title={TOWN3D_FORTRESS_SPOT.shortLabel} aria-label={TOWN3D_FORTRESS_SPOT.shortLabel}
            type="button"
            data-testid={`town3d-warp-${TOWN3D_FORTRESS_SPOT.id}`}
            onClick={() => onTeleportLandmark(TOWN3D_FORTRESS_SPOT.id)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              townState.districtLabel.includes('Benteng Gunung') ||
              townState.districtLabel.includes('Jalur Bukit')
                ? 'bg-[#6FA0E8] text-[#181411] border-[#6FA0E8]'
                : 'bg-[#1D2432] hover:bg-[#273144] text-[#C9DFFF] border-[#6FA0E8]/40'
            }`}
          >
            <MapPin className="w-3 h-3 shrink-0" />
            <span>{TOWN3D_FORTRESS_SPOT.shortLabel}</span>
          </button>
          {TOWN3D_LANDMARKS.filter((lm) => lm.id !== 'pin_home').map((lm) => {
            const isNear = nearby?.id === lm.id;
            return (
              <button title={lm.shortLabel} aria-label={lm.shortLabel}
                key={lm.id}
                type="button"
                data-testid={`town3d-warp-${lm.id}`}
                onClick={() => onTeleportLandmark(lm.id)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  isNear
                    ? 'bg-[#E87A3E] text-[#181411] border-[#E87A3E] font-semibold'
                    : 'bg-[#241E1A] hover:bg-[#322A24] text-[#E6DDD3] border-[#FAF6F0]/10'
                }`}
              >
                <MapPin className="w-3 h-3 shrink-0" />
                <span>{lm.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
