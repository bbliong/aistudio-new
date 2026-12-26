import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  Armchair,
  Camera,
  ChevronDown,
  ChevronUp,
  Clapperboard,
  DoorOpen,
  Eye,
  EyeOff,
  Film,
  Image as ImageIcon,
  LayoutGrid,
  Map as MapIcon,
  Moon,
  Palette,
  Pause,
  Play,
  Plus,
  Repeat,
  RotateCcw,
  Search,
  Smile,
  Sparkles,
  Square,
  Sun,
  Sunrise,
  Sunset,
  Trash2,
  Upload,
  Users,
  Video,
} from 'lucide-react';
import {
  DeterministicRenderConfig,
  RenderProgress,
  VideoRenderQualityPreset,
  VideoRenderSourceMode,
  VideoResolutionPreset,
} from '../studio/stageVideoRecorder';
import {SteppedMotionMode} from '../studio/stageLogic';
import {
  ACTION_PACKS,
  ActionClipDef,
  ActionPackId,
  CameraLensMm,
  CAST_PRESETS,
  CHARACTERS,
  ColorManagementMode,
  EXPRESSION_PRESETS,
  EXTREME_EXPRESSIONS,
  EYE_MORPH_NAMES,
  HAND_SHAPES,
  HandShapeName,
  HybridPropMode,
  getStagePropDef,
  MOUTH_MORPH_NAMES,
  NAOKI_EXTRA_MORPHS,
  PROP_CATEGORIES,
  PROP_QUICK_PACKS,
  PropCategoryId,
  ROOM_PLATES,
  RoomPlateId,
  SHOT_PRESETS,
  StageCameraMode,
  STAGE_PROPS,
  StagePropId,
  VISEME_QUICK_LIST,
  WORLD_DISTRICTS,
  WorldDistrictId,
  filterStageProps,
  getStagePropCategoryCounts,
} from '../studio/catalog';
import {isFull3DRoomSupported} from '../studio/full3dRoomRegistry';
import {
  CameraPresetId,
  PlaybackTelemetry,
  RenderStyleMode,
  StageActorSpec,
} from '../studio/HaloStageEngine';
import {OneShotId} from '../studio/oneShotChoreography';
import {radToDisplayDeg, StagePropInstance} from '../studio/propTransform';
import {
  DefaultRoomItemInfo,
  DefaultRoomItemOverride,
  resolveDefaultRoomItemState,
} from '../studio/defaultRoomItemTransform';
import {RoomPovDef, RoomPovId} from '../studio/roomPovs';
import {getActivePovPropMeta} from '../studio/povAccessoryCatalog';
import {
  COLOR_GRADE_PRESETS,
  ColorGradePresetId,
  ColorGradeSettings,
} from '../studio/colorGrading';
import {
  TIME_OF_DAY_SCENARIOS,
  TimeOfDayId,
  TimeOfDaySettings,
} from '../studio/timeOfDay';
import {StageLightItem, StageLightPresetDef, StageLightsSettings} from '../studio/stageLights';
import {StageLightsPanel} from './StageLightsPanel';
import {
  filterCatalogActions,
  formatFrameReadout,
  inferSuggestedPropsForAction,
} from '../studio/stageLogic';

export type DockTabId = 'karakter' | 'aksi' | 'ekspresi' | 'panggung';

interface ControlDockProps {
  embedded?: boolean;
  collapsed: boolean;
  onToggleCollapse: () => void;
  activeTab: DockTabId;
  onSelectTab: (tab: DockTabId) => void;

  // Stage actors
  actors: StageActorSpec[];
  selectedActorUid: string;
  onSelectActor: (uid: string) => void;
  onSwitchActorCharacter: (uid: string, characterId: string) => void;
  onAddActor: (characterId: string) => void;
  onRemoveActor: (uid: string) => void;
  onUpdateActorTransform: (
    uid: string,
    patch: Partial<Pick<StageActorSpec, 'x' | 'z' | 'rotY' | 'scaleMultiplier'>>,
  ) => void;
  onApplyCastPreset: (presetId: string) => void;

  // Actions & playback
  actions: ActionClipDef[];
  telemetry: PlaybackTelemetry;
  isPlaying: boolean;
  onTogglePlay: () => void;
  playbackSpeed: number;
  onChangeSpeed: (speed: number) => void;
  stepped12fps: boolean;
  onToggleStepped12fps: () => void;
  onSeek: (timeSec: number) => void;
  onSelectAction: (actionName: string) => void;

  // Expressions & hands
  onApplyExpressionPreset: (presetId: string) => void;
  onChangeMorphWeight: (morphName: string, value: number) => void;
  onResetMorphs: () => void;
  onChangeHandPose: (side: 'left' | 'right' | 'both', pose: HandShapeName) => void;
  autoBlink: boolean;
  onToggleAutoBlink: () => void;

  // Stage, camera & NPR
  renderStyle: RenderStyleMode;
  onChangeRenderStyle: (mode: RenderStyleMode) => void;
  outlineThickness: number;
  onChangeOutlineThickness: (val: number) => void;
  coloredLineArt: boolean;
  onChangeColoredLineArt: (val: boolean) => void;
  groundOffsetY: number;
  onChangeGroundOffsetY: (val: number) => void;
  shadowOpacity: number;
  onChangeShadowOpacity: (val: number) => void;
  activeProps: StagePropId[];
  propInstances: StagePropInstance[];
  selectedPropUid: string | null;
  onSelectPropInstance: (uid: string | null) => void;
  onRemovePropInstance: (uid: string) => void;
  onToggleProp: (propId: StagePropId) => void;
  onEnableProps: (propIds: StagePropId[]) => void;
  onApplyPropPack: (propIds: readonly StagePropId[]) => void;
  onClearProps: () => void;
  defaultRoomItems: DefaultRoomItemInfo[];
  defaultItemOverrides: Record<string, DefaultRoomItemOverride>;
  selectedDefaultItemId: string | null;
  onSelectDefaultItem: (id: string | null) => void;
  onToggleDefaultItemHidden: (id: string) => void;
  onResetAllDefaultItems: () => void;
  onSelectCameraPreset: (preset: CameraPresetId) => void;
  activeShot: CameraPresetId;
  autoShot: boolean;
  onToggleAutoShot: () => void;
  activeOneShot: OneShotId | null;
  onToggleStairsOneShot: () => void;
  onToggleBallChaseShot: () => void;
  onToggleBedTossShot: () => void;
  isRecordingVideo: boolean;
  onToggleRecordVideo: () => void;
  ffmpegAvailable?: boolean;
  renderConfig?: DeterministicRenderConfig;
  onPatchRenderConfig?: (patch: Partial<DeterministicRenderConfig>) => void;
  renderSourceMode?: VideoRenderSourceMode;
  onChangeRenderSourceMode?: (mode: VideoRenderSourceMode) => void;
  renderProgress?: RenderProgress | null;
  onDownloadMultiShotSheet: () => void;

  // Hybrid 2.5D Room & Production Settings
  roomPlateId: RoomPlateId;
  onSelectRoomPlate: (id: RoomPlateId) => void;
  roomPovId: RoomPovId;
  roomPovs: RoomPovDef[];
  onSelectRoomPov: (povId: RoomPovId) => void;
  onOpenWorldMap: () => void;
  hybridPropMode: HybridPropMode;
  onChangeHybridPropMode: (mode: HybridPropMode) => void;
  manualSquish: number;
  onChangeManualSquish: (val: number) => void;
  onPulseSofaBounce: () => void;
  onToggleSitOnSofa: () => void;
  isSelectedActorSeated: boolean;
  doorsOpen: boolean;
  onToggleDoorsOpen: () => void;
  colorManagement: ColorManagementMode;
  onChangeColorManagement: (mode: ColorManagementMode) => void;
  colorGrade: ColorGradeSettings;
  onSelectColorGradePreset: (preset: ColorGradePresetId) => void;
  onPatchColorGrade: (patch: Partial<ColorGradeSettings>) => void;
  onResetColorGrade: () => void;
  timeOfDay: TimeOfDaySettings;
  isRoomOutdoor: boolean;
  onSelectTimeOfDay: (id: TimeOfDayId) => void;
  onPatchTimeOfDay: (patch: Partial<TimeOfDaySettings>) => void;
  stageLights: StageLightsSettings;
  onToggleStageLightsEnabled: () => void;
  onToggleStageLightHandles: () => void;
  onSelectStageLight: (id: string) => void;
  onPatchStageLight: (id: string, patch: Partial<StageLightItem>) => void;
  onAddStageLight: () => void;
  onRemoveStageLight: (id: string) => void;
  onApplyStageLightPreset: (presetId: StageLightPresetDef['id']) => void;
  cameraLensMm: CameraLensMm;
  onChangeCameraLensMm: (mm: CameraLensMm) => void;
  cameraMode: StageCameraMode;
  onChangeCameraMode: (mode: StageCameraMode) => void;

  // Custom Background controls
  bgUrlInput: string;
  bgFit: 'cover' | 'contain';
  onApplyBgUrl: (url: string) => void;
  onUploadBgFile: (file: File) => void;
  onChangeBgFit: (fit: 'cover' | 'contain') => void;
}

const SPEED_STEPS = [0.5, 1, 1.5] as const;
const LENS_OPTIONS: CameraLensMm[] = [50, 85, 150];

export const ControlDock: React.FC<ControlDockProps> = ({
  embedded = false,
  collapsed,
  onToggleCollapse,
  activeTab,
  onSelectTab,
  actors,
  selectedActorUid,
  onSelectActor,
  onSwitchActorCharacter,
  onAddActor,
  onRemoveActor,
  onUpdateActorTransform,
  onApplyCastPreset,
  actions,
  telemetry,
  isPlaying,
  onTogglePlay,
  playbackSpeed,
  onChangeSpeed,
  stepped12fps,
  onToggleStepped12fps,
  onSeek,
  onSelectAction,
  onApplyExpressionPreset,
  onChangeMorphWeight,
  onResetMorphs,
  onChangeHandPose,
  autoBlink,
  onToggleAutoBlink,
  renderStyle,
  onChangeRenderStyle,
  outlineThickness,
  onChangeOutlineThickness,
  coloredLineArt,
  onChangeColoredLineArt,
  groundOffsetY,
  onChangeGroundOffsetY,
  shadowOpacity,
  onChangeShadowOpacity,
  activeProps,
  propInstances,
  selectedPropUid,
  onSelectPropInstance,
  onRemovePropInstance,
  onToggleProp,
  onEnableProps,
  onApplyPropPack,
  onClearProps,
  defaultRoomItems,
  defaultItemOverrides,
  selectedDefaultItemId,
  onSelectDefaultItem,
  onToggleDefaultItemHidden,
  onResetAllDefaultItems,
  onSelectCameraPreset,
  activeShot,
  autoShot,
  onToggleAutoShot,
  activeOneShot,
  onToggleStairsOneShot,
  onToggleBallChaseShot,
  onToggleBedTossShot,
  isRecordingVideo,
  onToggleRecordVideo,
  ffmpegAvailable = false,
  renderConfig,
  onPatchRenderConfig,
  renderSourceMode = 'auto',
  onChangeRenderSourceMode,
  renderProgress = null,
  onDownloadMultiShotSheet,
  roomPlateId,
  onSelectRoomPlate,
  roomPovId,
  roomPovs,
  onSelectRoomPov,
  onOpenWorldMap,
  hybridPropMode,
  onChangeHybridPropMode,
  manualSquish,
  onChangeManualSquish,
  onPulseSofaBounce,
  onToggleSitOnSofa,
  isSelectedActorSeated,
  doorsOpen,
  onToggleDoorsOpen,
  colorManagement,
  onChangeColorManagement,
  colorGrade,
  onSelectColorGradePreset,
  onPatchColorGrade,
  onResetColorGrade,
  timeOfDay,
  isRoomOutdoor,
  onSelectTimeOfDay,
  onPatchTimeOfDay,
  stageLights,
  onToggleStageLightsEnabled,
  onToggleStageLightHandles,
  onSelectStageLight,
  onPatchStageLight,
  onAddStageLight,
  onRemoveStageLight,
  onApplyStageLightPreset,
  cameraLensMm,
  onChangeCameraLensMm,
  cameraMode,
  onChangeCameraMode,
  bgUrlInput,
  bgFit,
  onApplyBgUrl,
  onUploadBgFile,
  onChangeBgFit,
}) => {
  const [packFilter, setPackFilter] = useState<ActionPackId>('all');
  const [soloOnly, setSoloOnly] = useState(false);
  const [actionQuery, setActionQuery] = useState('');
  const [districtFilter, setDistrictFilter] = useState<'all' | WorldDistrictId>('all');
  const [roomQuery, setRoomQuery] = useState('');
  const [propCategory, setPropCategory] = useState<'all' | PropCategoryId>('all');
  const [propQuery, setPropQuery] = useState('');
  const [urlDraft, setUrlDraft] = useState(bgUrlInput);
  const [morphSection, setMorphSection] = useState<'preset' | 'sliders'>('preset');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const propCategoryCounts = useMemo(() => getStagePropCategoryCounts(), []);
  const filteredStageProps = useMemo(
    () => filterStageProps(propCategory, propQuery),
    [propCategory, propQuery],
  );

  useEffect(() => {
    setUrlDraft(bgUrlInput);
  }, [bgUrlInput]);

  const selectedActor = useMemo(
    () => actors.find((a) => a.uid === selectedActorUid) ?? actors[0],
    [actors, selectedActorUid],
  );

  const activePlate = useMemo(
    () => ROOM_PLATES.find((r) => r.id === roomPlateId) ?? ROOM_PLATES[0],
    [roomPlateId],
  );

  const activePropMeta = useMemo(
    () => getActivePovPropMeta(activePlate, roomPovId),
    [activePlate, roomPovId],
  );

  const activeRigType = selectedActor?.character.rigType ?? 'halo_cat';

  const rigAvailableActions = useMemo(
    () =>
      filterCatalogActions(actions, {
        pack: 'all',
        soloOnly: false,
        query: '',
        rigType: activeRigType,
      }),
    [actions, activeRigType],
  );

  const packCounts = useMemo(() => {
    const counts: Partial<Record<ActionPackId, number>> = {all: rigAvailableActions.length};
    for (const clip of rigAvailableActions) {
      counts[clip.pack] = (counts[clip.pack] ?? 0) + 1;
    }
    return counts;
  }, [rigAvailableActions]);

  const visibleActionPacks = useMemo(
    () => ACTION_PACKS.filter((p) => p.id === 'all' || (packCounts[p.id] ?? 0) > 0),
    [packCounts],
  );

  useEffect(() => {
    if (packFilter !== 'all' && !(packCounts[packFilter] ?? 0)) {
      setPackFilter('all');
    }
  }, [packFilter, packCounts]);

  const filteredActions = useMemo(
    () =>
      filterCatalogActions(actions, {
        pack: packFilter,
        soloOnly,
        query: actionQuery,
        rigType: activeRigType,
      }),
    [actions, packFilter, soloOnly, actionQuery, activeRigType],
  );

  const activeActionDef = useMemo(
    () => actions.find((a) => a.action === selectedActor?.actionName),
    [actions, selectedActor?.actionName],
  );

  const suggestedProps = useMemo(
    () => (activeActionDef ? inferSuggestedPropsForAction(activeActionDef) : []),
    [activeActionDef],
  );

  const frameInfo = formatFrameReadout(telemetry.timeSec, telemetry.durationSec, 24);

  const handleSpeedCycle = () => {
    const idx = SPEED_STEPS.indexOf(playbackSpeed as 0.5 | 1 | 1.5);
    const next = SPEED_STEPS[(idx + 1) % SPEED_STEPS.length];
    onChangeSpeed(next);
  };

  const handleBgFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = urlDraft.trim();
    if (trimmed) {
      onApplyBgUrl(trimmed);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onUploadBgFile(file);
    }
    e.target.value = '';
  };

  const tabs: Array<{id: DockTabId; label: string; shortLabel: string; icon: React.ReactNode}> = [
    {id: 'karakter', label: 'Karakter', shortLabel: 'Karakter', icon: <Users className="w-4 h-4 md:w-3.5 md:h-3.5" />},
    {id: 'aksi', label: 'Aksi', shortLabel: 'Aksi', icon: <Film className="w-4 h-4 md:w-3.5 md:h-3.5" />},
    {id: 'ekspresi', label: 'Ekspresi', shortLabel: 'Ekspresi', icon: <Smile className="w-4 h-4 md:w-3.5 md:h-3.5" />},
    {id: 'panggung', label: 'Panggung', shortLabel: 'Panggung', icon: <ImageIcon className="w-4 h-4 md:w-3.5 md:h-3.5" />},
  ];

  const activeTabMeta = tabs.find((t) => t.id === activeTab) ?? tabs[0];

  const renderTabBody = () => (
    <>
      {/* TAB 1: KARAKTER */}
      {activeTab === 'karakter' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#FAF6F0]/8">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs text-[#B8ADA0] mr-0.5">Formasi:</span>
              {CAST_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onApplyCastPreset(preset.id)}
                  className="px-2.5 py-1.5 md:py-1 rounded-md bg-[#26201C] hover:bg-[#332B25] text-xs font-medium text-[#E9DFD3] border border-[#FAF6F0]/10 transition-colors whitespace-nowrap"
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs text-[#B8ADA0]">Di panggung ({actors.length}):</span>
              {actors.map((actor) => {
                const isSel = actor.uid === selectedActor?.uid;
                return (
                  <div key={actor.uid} className="inline-flex items-center">
                    <button
                      type="button"
                      onClick={() => onSelectActor(actor.uid)}
                      className={`px-2.5 py-1.5 md:py-1 rounded-l-md text-xs font-medium border transition-colors whitespace-nowrap ${
                        actors.length === 1 ? 'rounded-r-md' : ''
                      } ${
                        isSel
                          ? 'bg-[#E87A3E] text-[#181411] border-[#E87A3E]'
                          : 'bg-[#26201C] text-[#E9DFD3] border-[#FAF6F0]/12 hover:bg-[#332B25]'
                      }`}
                    >
                      {actor.character.name}
                    </button>
                    {actors.length > 1 && (
                      <button
                        type="button"
                        onClick={() => onRemoveActor(actor.uid)}
                        aria-label={`Hapus ${actor.character.name} dari panggung`}
                        className="px-2 py-1.5 md:px-1.5 md:py-1 rounded-r-md bg-[#26201C] hover:bg-[#5E261C] text-[#B8ADA0] hover:text-[#FAF6F0] border border-l-0 border-[#FAF6F0]/12 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5 md:w-3 md:h-3" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {selectedActor && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 md:gap-3 pb-2.5 border-b border-[#FAF6F0]/8">
              <div className="flex flex-col gap-1.5 md:gap-1">
                <div className="flex items-center justify-between gap-2 text-xs md:text-[11px] text-[#B8ADA0]">
                  <span>Ukuran ({selectedActor.character.name})</span>
                  <div className="inline-flex items-center gap-1.5">
                    <span className="font-mono-tabular text-[#E9DFD3]">
                      {Math.round((selectedActor.scaleMultiplier ?? 1) * 100)}% (
                      {(
                        selectedActor.character.canonicalScale *
                        (selectedActor.scaleMultiplier ?? 1)
                      ).toFixed(2)}
                      ×)
                    </span>
                    {Math.abs((selectedActor.scaleMultiplier ?? 1) - 1) > 0.01 && (
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateActorTransform(selectedActor.uid, {scaleMultiplier: 1})
                        }
                        aria-label="Reset ukuran karakter ke 100%"
                        className="px-1.5 py-0.5 rounded bg-[#2A231E] hover:bg-[#382F28] text-[10px] font-medium text-[#E87A3E] border border-[#E87A3E]/35 transition-colors"
                      >
                        Reset
                      </button>
                    )}
                  </div>
                </div>
                <input
                  type="range"
                  aria-label="Ukuran karakter"
                  min={0.4}
                  max={2.0}
                  step={0.05}
                  value={selectedActor.scaleMultiplier ?? 1}
                  onChange={(e) =>
                    onUpdateActorTransform(selectedActor.uid, {
                      scaleMultiplier: Number(e.target.value),
                    })
                  }
                  className="studio-slider w-full"
                />
              </div>

              <label className="flex flex-col gap-1.5 md:gap-1">
                <span className="flex justify-between text-xs md:text-[11px] text-[#B8ADA0]">
                  <span>Posisi Kiri / Kanan</span>
                  <span className="font-mono-tabular text-[#E9DFD3]">
                    {selectedActor.x.toFixed(2)}m
                  </span>
                </span>
                <input
                  type="range"
                  min={-2.8}
                  max={2.8}
                  step={0.05}
                  value={selectedActor.x}
                  onChange={(e) =>
                    onUpdateActorTransform(selectedActor.uid, {x: Number(e.target.value)})
                  }
                  className="studio-slider w-full"
                />
              </label>

              <label className="flex flex-col gap-1.5 md:gap-1">
                <span className="flex justify-between text-xs md:text-[11px] text-[#B8ADA0]">
                  <span>Kedalaman Depan / Belakang</span>
                  <span className="font-mono-tabular text-[#E9DFD3]">
                    {selectedActor.z.toFixed(2)}m
                  </span>
                </span>
                <input
                  type="range"
                  min={-2.0}
                  max={1.6}
                  step={0.05}
                  value={selectedActor.z}
                  onChange={(e) =>
                    onUpdateActorTransform(selectedActor.uid, {z: Number(e.target.value)})
                  }
                  className="studio-slider w-full"
                />
              </label>

              <label className="flex flex-col gap-1.5 md:gap-1">
                <span className="flex justify-between text-xs md:text-[11px] text-[#B8ADA0]">
                  <span>Arah Hadap</span>
                  <span className="font-mono-tabular text-[#E9DFD3]">
                    {Math.round((selectedActor.rotY * 180) / Math.PI)}°
                  </span>
                </span>
                <input
                  type="range"
                  min={-Math.PI}
                  max={Math.PI}
                  step={0.05}
                  value={selectedActor.rotY}
                  onChange={(e) =>
                    onUpdateActorTransform(selectedActor.uid, {rotY: Number(e.target.value)})
                  }
                  className="studio-slider w-full"
                />
              </label>
            </div>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
            {CHARACTERS.map((char) => {
              const isActive = selectedActor?.character.id === char.id;
              return (
                <div
                  key={char.id}
                  className={`flex items-center justify-between gap-1.5 p-2 rounded-lg border transition-colors ${
                    isActive
                      ? 'bg-[#2B231D] border-[#E87A3E]'
                      : 'bg-[#201B17] border-[#FAF6F0]/8 hover:border-[#FAF6F0]/22'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() =>
                      selectedActor && onSwitchActorCharacter(selectedActor.uid, char.id)
                    }
                    className="flex items-center gap-2 min-w-0 flex-1 text-left focus-visible:outline-2 focus-visible:outline-[#E87A3E] rounded"
                  >
                    <span
                      className="w-8 h-8 md:w-7 md:h-7 rounded-md shrink-0 border border-black/25 flex items-center justify-center text-[11px] font-bold text-[#181411]"
                      style={{
                        background: `linear-gradient(135deg, ${char.swatchColor} 65%, ${char.accentColor} 65%)`,
                      }}
                      aria-hidden="true"
                    >
                      {char.name.slice(0, 2)}
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#FAF6F0] truncate">
                        {char.name}{' '}
                        <span className="font-mono-tabular font-normal text-[11px] text-[#B8ADA0]">
                          {char.canonicalScale.toFixed(2)}×
                        </span>
                      </div>
                      <div className="text-[11px] text-[#A4998D] truncate">{char.description}</div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => onAddActor(char.id)}
                    aria-label={`Tambah ${char.name} ke panggung`}
                    title={`Tambah ${char.name} ke panggung`}
                    className="w-8 h-8 md:w-7 md:h-7 rounded-md bg-[#2A231E] hover:bg-[#E87A3E] text-[#D8CEC2] hover:text-[#181411] inline-flex items-center justify-center shrink-0 transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: AKSI (76+ CLIPS) */}
      {activeTab === 'aksi' && (
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[150px] sm:max-w-[240px]">
              <Search className="w-3.5 h-3.5 text-[#9B8F83] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={actionQuery}
                onChange={(e) => setActionQuery(e.target.value)}
                placeholder={`Cari ${rigAvailableActions.length} aksi...`}
                aria-label="Cari aksi animasi"
                className="w-full pl-8 pr-3 py-2 md:py-1.5 rounded-md bg-[#120F0D] border border-[#FAF6F0]/12 text-xs text-[#FAF6F0] placeholder:text-[#84796E] focus:outline-none focus:border-[#E87A3E]"
              />
            </div>

            <label className="inline-flex items-center gap-1.5 text-xs text-[#D8CEC2] cursor-pointer select-none whitespace-nowrap py-1">
              <input
                type="checkbox"
                checked={soloOnly}
                onChange={(e) => setSoloOnly(e.target.checked)}
                className="accent-[#E87A3E] rounded w-4 h-4 md:w-3.5 md:h-3.5"
              />
              <span>Solo bersih</span>
            </label>

            {suggestedProps.length > 0 && (
              <button
                type="button"
                onClick={() => onEnableProps(suggestedProps)}
                className="px-2.5 py-1.5 md:py-1 rounded-md bg-[#E87A3E]/20 hover:bg-[#E87A3E]/30 text-xs font-medium text-[#F7B186] border border-[#E87A3E]/45 whitespace-nowrap"
              >
                + Properti ({suggestedProps.join(', ')})
              </button>
            )}

            <span className="text-[11px] text-[#9B8F83] font-mono-tabular ml-auto">
              {filteredActions.length} klip
            </span>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 studio-scroll">
            {visibleActionPacks.map((pack) => {
              const active = packFilter === pack.id;
              const count = packCounts[pack.id] ?? 0;
              return (
                <button
                  key={pack.id}
                  type="button"
                  onClick={() => setPackFilter(pack.id)}
                  className={`px-3 py-1.5 md:px-2.5 md:py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#E87A3E] text-[#181411]'
                      : 'bg-[#241E1A] text-[#B8ADA0] hover:text-[#FAF6F0]'
                  }`}
                >
                  {pack.label} ({count})
                </button>
              );
            })}
          </div>

          {filteredActions.length === 0 ? (
            <div className="py-6 text-center text-xs text-[#9B8F83]">
              Tidak ada aksi yang cocok dengan pencarian &ldquo;{actionQuery}&rdquo;.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {filteredActions.map((clip) => {
                const isCurrent = selectedActor?.actionName === clip.action;
                const note = clip.soloClean
                  ? 'Solo bersih'
                  : [clip.requiresProp, clip.requiresPartner].filter(Boolean).join(' · ');
                return (
                  <button
                    key={clip.action}
                    type="button"
                    onClick={() => onSelectAction(clip.action)}
                    className={`flex items-center justify-between gap-2 px-3 py-2.5 md:py-2 rounded-lg border text-left transition-colors focus-visible:outline-2 focus-visible:outline-[#E87A3E] ${
                      isCurrent
                        ? 'bg-[#2D221B] border-[#E87A3E] text-[#FAF6F0]'
                        : 'bg-[#201B17] border-[#FAF6F0]/8 text-[#E5DBD0] hover:border-[#FAF6F0]/24'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-medium truncate">{clip.title}</div>
                      <div className="text-[11px] text-[#9E9286] truncate">
                        {clip.pack} · {note}
                      </div>
                    </div>
                    <span className="font-mono-tabular text-[11px] text-[#B8ADA0] shrink-0">
                      {clip.length}f
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: EKSPRESI & TANGAN */}
      {activeTab === 'ekspresi' && selectedActor && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#FAF6F0]/8">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs text-[#B8ADA0] mr-0.5">Ekstrem:</span>
              {EXTREME_EXPRESSIONS.map((ex) => {
                const active = selectedActor.actionName === ex.action;
                return (
                  <button
                    key={ex.action}
                    type="button"
                    onClick={() => onSelectAction(ex.action)}
                    className={`px-2.5 py-1.5 md:py-1 rounded-md text-xs font-medium border transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#E87A3E] text-[#181411] border-[#E87A3E]'
                        : 'bg-[#241E1A] text-[#E5DBD0] border-[#FAF6F0]/10 hover:border-[#FAF6F0]/28'
                    }`}
                  >
                    {ex.title}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2">
              <label className="inline-flex items-center gap-1.5 text-xs text-[#D8CEC2] cursor-pointer whitespace-nowrap">
                <input
                  type="checkbox"
                  checked={autoBlink}
                  onChange={onToggleAutoBlink}
                  className="accent-[#E87A3E] w-4 h-4 md:w-3.5 md:h-3.5"
                />
                <span>Kedip otomatis</span>
              </label>
              <button
                type="button"
                onClick={onResetMorphs}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 md:px-2 md:py-1 rounded-md bg-[#241E1A] hover:bg-[#312A24] text-xs text-[#D8CEC2] border border-[#FAF6F0]/10 whitespace-nowrap"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs text-[#B8ADA0] mr-0.5">Tangan:</span>
              {HAND_SHAPES.map((pose) => {
                const active =
                  selectedActor.handLeft === pose && selectedActor.handRight === pose;
                return (
                  <button
                    key={pose}
                    type="button"
                    onClick={() => onChangeHandPose('both', pose)}
                    className={`px-2.5 py-1.5 md:py-1 rounded-md text-xs font-medium border transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#FAF6F0] text-[#181411] border-[#FAF6F0]'
                        : 'bg-[#241E1A] text-[#D8CEC2] border-[#FAF6F0]/10 hover:border-[#FAF6F0]/26'
                    }`}
                  >
                    {pose}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1 bg-[#120F0D] p-0.5 rounded-md border border-[#FAF6F0]/10">
              <button
                type="button"
                onClick={() => setMorphSection('preset')}
                className={`px-2.5 py-1.5 md:py-1 rounded text-xs font-medium whitespace-nowrap ${
                  morphSection === 'preset'
                    ? 'bg-[#332B25] text-[#FAF6F0]'
                    : 'text-[#9B8F83] hover:text-[#FAF6F0]'
                }`}
              >
                Preset & Viseme
              </button>
              <button
                type="button"
                onClick={() => setMorphSection('sliders')}
                className={`px-2.5 py-1.5 md:py-1 rounded text-xs font-medium whitespace-nowrap ${
                  morphSection === 'sliders'
                    ? 'bg-[#332B25] text-[#FAF6F0]'
                    : 'text-[#9B8F83] hover:text-[#FAF6F0]'
                }`}
              >
                Slider (20+)
              </button>
            </div>
          </div>

          {morphSection === 'preset' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
              <div className="space-y-1.5">
                <div className="text-[11px] font-medium text-[#B8ADA0]">Ekspresi Wajah</div>
                <div className="flex flex-wrap gap-1.5">
                  {EXPRESSION_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => onApplyExpressionPreset(preset.id)}
                      className="px-3 py-2 md:px-2.5 md:py-1.5 rounded-md bg-[#241E1A] hover:bg-[#332B25] text-xs text-[#FAF6F0] border border-[#FAF6F0]/10 transition-colors whitespace-nowrap"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="space-y-1.5">
                <div className="text-[11px] font-medium text-[#B8ADA0]">Viseme Lip-Sync</div>
                <div className="flex flex-wrap gap-1.5">
                  {VISEME_QUICK_LIST.map((vis) => (
                    <button
                      key={vis.id}
                      type="button"
                      onClick={() => onApplyExpressionPreset(vis.id)}
                      className="min-w-[44px] md:min-w-[40px] px-2.5 py-2 md:py-1.5 rounded-md bg-[#241E1A] hover:bg-[#332B25] text-xs font-mono-tabular font-medium text-[#FAF6F0] border border-[#FAF6F0]/10 transition-colors"
                    >
                      {vis.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-3 md:gap-y-2 pt-1">
              {[
                ...MOUTH_MORPH_NAMES,
                ...EYE_MORPH_NAMES,
                ...(selectedActor.character.rigType === 'naoki' ? NAOKI_EXTRA_MORPHS : []),
              ].map((name) => {
                const val = selectedActor.morphWeights[name] ?? 0;
                return (
                  <label key={name} className="flex flex-col gap-1 md:gap-0.5">
                    <span className="flex justify-between text-xs md:text-[11px] text-[#C8BEB3]">
                      <span className="truncate">{name}</span>
                      <span className="font-mono-tabular text-[#9B8F83]">
                        {Math.round(val * 100)}%
                      </span>
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={val}
                      onChange={(e) => onChangeMorphWeight(name, Number(e.target.value))}
                      className="studio-slider w-full"
                    />
                  </label>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: PANGGUNG 2.5D & LATAR */}
      {activeTab === 'panggung' && (
        <div className="studio-stage-sections grid grid-cols-1 gap-4">
          {/* Left: Hybrid 2.5D Room Switcher, Interactive Hero Props & Background */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-[#FAF6F0]">Dunia &amp; Panggung 2.5D</span>
                <button
                  type="button"
                  onClick={onOpenWorldMap}
                  className="inline-flex items-center gap-1 px-2.5 py-1 md:px-2 md:py-0.5 rounded-md bg-[#E87A3E] hover:bg-[#F08950] text-xs md:text-[11px] font-semibold text-[#181411] transition-colors whitespace-nowrap"
                >
                  <MapIcon className="w-3 h-3" />
                  <span>Peta Kota</span>
                </button>
              </div>
              <div className="flex items-center gap-1 bg-[#120F0D] p-0.5 rounded-md border border-[#FAF6F0]/10">
                {(
                  [
                    ['hero3d', 'Hero 3D'],
                    ['projected', 'Proyeksi'],
                    ['off', '2D Saja'],
                  ] as Array<[HybridPropMode, string]>
                ).map(([mode, label]) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => onChangeHybridPropMode(mode)}
                    className={`px-2.5 py-1 md:px-2 md:py-0.5 rounded text-xs md:text-[11px] font-medium whitespace-nowrap ${
                      hybridPropMode === mode
                        ? 'bg-[#E87A3E] text-[#181411]'
                        : 'text-[#9B8F83] hover:text-[#FAF6F0]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* District Quick Filter Tabs + Compact Room Search */}
            <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-1.5">
              <div className="flex items-center gap-1 overflow-x-auto pb-0.5 studio-scroll min-w-0">
                <button
                  type="button"
                  onClick={() => setDistrictFilter('all')}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors ${
                    districtFilter === 'all'
                      ? 'bg-[#332B25] text-[#FAF6F0]'
                      : 'bg-[#1D1814] text-[#9B8F83] hover:text-[#FAF6F0]'
                  }`}
                >
                  Semua ({ROOM_PLATES.length})
                </button>
                {WORLD_DISTRICTS.map((dist) => {
                  const active = districtFilter === dist.id;
                  return (
                    <button
                      key={dist.id}
                      type="button"
                      onClick={() => setDistrictFilter(dist.id)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors ${
                        active
                          ? 'bg-[#332B25] text-[#FAF6F0]'
                          : 'bg-[#1D1814] text-[#9B8F83] hover:text-[#FAF6F0]'
                      }`}
                    >
                      {dist.label}
                    </button>
                  );
                })}
              </div>
              <label className="relative w-full sm:w-44 shrink-0">
                <Search className="w-3 h-3 text-[#9B8F83] absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={roomQuery}
                  onChange={(e) => setRoomQuery(e.target.value)}
                  placeholder="Cari tempat..."
                  aria-label="Cari lokasi panggung"
                  className="w-full pl-6 pr-2 py-1 rounded-md bg-[#1D1814] border border-[#FAF6F0]/10 text-[11px] text-[#FAF6F0] placeholder:text-[#84786D] focus:outline-none focus:border-[#E87A3E]"
                />
              </label>
            </div>

            {/* Built-in Room Plates */}
            <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto studio-scroll pr-0.5">
              {ROOM_PLATES.filter((plate) => {
                if (districtFilter !== 'all' && plate.district !== districtFilter) return false;
                const q = roomQuery.trim().toLowerCase();
                if (!q) return true;
                return (
                  plate.label.toLowerCase().includes(q) ||
                  plate.description.toLowerCase().includes(q)
                );
              }).map((plate) => {
                const active = roomPlateId === plate.id;
                const hasFull3d = isFull3DRoomSupported(plate.id);
                return (
                  <button
                    key={plate.id}
                    type="button"
                    onClick={() => onSelectRoomPlate(plate.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 md:px-2.5 md:py-1.5 rounded-md text-xs font-medium border transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#FAF6F0] text-[#181411] border-[#FAF6F0]'
                        : 'bg-[#241E1A] text-[#E5DBD0] border-[#FAF6F0]/10 hover:border-[#FAF6F0]/28'
                    }`}
                  >
                    <span>{plate.label}</span>
                    {hasFull3d && (
                      <span
                        className={`px-1 py-0.5 rounded text-[9px] font-bold leading-none ${
                          active
                            ? 'bg-[#181411] text-[#7CC8FF]'
                            : 'bg-[#7CC8FF]/18 text-[#8ED0FF]'
                        }`}
                      >
                        3D
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* 4-POV Visual Thumbnail Switcher (Bluey-style Multi-Angle Cuts) */}
            <div className="space-y-1.5 pt-1 border-t border-[#FAF6F0]/8">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-semibold text-[#FAF6F0]">
                  Sudut Pandang Ruang (4 POV)
                </span>
                <span className="text-[#9B8F83] font-mono-tabular">Tombol V</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {roomPovs.map((pov) => {
                  const isActive = roomPovId === pov.id;
                  return (
                    <button
                      key={pov.id}
                      type="button"
                      data-testid={`pov-card-${pov.id}`}
                      aria-pressed={isActive}
                      title={`${pov.shortLabel} · ${pov.label} — ${pov.description}`}
                      onClick={() => onSelectRoomPov(pov.id)}
                      className={`group rounded-lg overflow-hidden border text-left transition-colors focus-visible:outline-2 focus-visible:outline-[#E87A3E] ${
                        isActive
                          ? 'border-[#E87A3E] bg-[#2D221B]'
                          : 'border-[#FAF6F0]/12 bg-[#1D1814] hover:border-[#FAF6F0]/32'
                      }`}
                    >
                      <div className="relative aspect-video w-full overflow-hidden bg-[#2A231E]">
                        <img
                          src={pov.url}
                          alt={`${activePlate.label} — ${pov.shortLabel} (${pov.label})`}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-105"
                        />
                        <span
                          className={`absolute top-1 left-1 px-1.5 py-0.5 rounded text-[10px] font-semibold leading-none ${
                            isActive
                              ? 'bg-[#E87A3E] text-[#181411]'
                              : 'bg-[#181411]/85 text-[#FAF6F0]'
                          }`}
                        >
                          {pov.shortLabel}
                        </span>
                      </div>
                      <div className="px-1.5 py-1">
                        <div className="text-[11px] font-medium text-[#FAF6F0] truncate">
                          {pov.label}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Interactive 2.5D Hero Prop Actions: Seat Squish & Hinged Props (All 4 POVs) */}
            {activePropMeta.hasProps && (
              <div
                data-testid="pov-props-panel"
                className="p-2.5 rounded-lg bg-[#201B17] border border-[#FAF6F0]/10 space-y-2.5 md:space-y-2"
              >
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    data-testid="btn-toggle-seat"
                    onClick={onToggleSitOnSofa}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 md:px-2.5 md:py-1.5 rounded-md text-xs font-medium border transition-colors whitespace-nowrap ${
                      isSelectedActorSeated
                        ? 'bg-[#E87A3E] text-[#181411] border-[#E87A3E]'
                        : 'bg-[#2B241F] hover:bg-[#362D27] text-[#FAF6F0] border-[#FAF6F0]/14'
                    }`}
                  >
                    <Armchair className="w-3.5 h-3.5" />
                    <span>
                      {isSelectedActorSeated
                        ? 'Turun ke Lantai'
                        : activePropMeta.seatLabel}
                    </span>
                  </button>

                  <button
                    type="button"
                    data-testid="btn-pulse-bounce"
                    onClick={onPulseSofaBounce}
                    className="px-3 py-2 md:px-2.5 md:py-1.5 rounded-md bg-[#2B241F] hover:bg-[#362D27] text-xs font-medium text-[#E9DFD3] border border-[#FAF6F0]/12 whitespace-nowrap"
                  >
                    Tes Pantul
                  </button>

                  {activePropMeta.hasDoors && (
                    <button
                      type="button"
                      data-testid="btn-toggle-doors"
                      onClick={onToggleDoorsOpen}
                      aria-pressed={doorsOpen}
                      className={`inline-flex items-center gap-1.5 px-3 py-2 md:px-2.5 md:py-1.5 rounded-md text-xs font-medium border transition-colors whitespace-nowrap ${
                        doorsOpen
                          ? 'bg-[#E87A3E] text-[#181411] border-[#E87A3E]'
                          : 'bg-[#2B241F] hover:bg-[#362D27] text-[#FAF6F0] border-[#FAF6F0]/14'
                      }`}
                    >
                      <DoorOpen className="w-3.5 h-3.5" />
                      <span>
                        {doorsOpen
                          ? activePropMeta.doorCloseLabel
                          : activePropMeta.doorOpenLabel}
                      </span>
                    </button>
                  )}
                </div>

                <label className="flex flex-col gap-1.5 md:gap-1">
                  <span className="flex justify-between text-xs md:text-[11px] text-[#B8ADA0]">
                    <span>{activePropMeta.squishLabel}</span>
                    <span className="font-mono-tabular text-[#E9DFD3]">
                      {Math.round(manualSquish * 100)}%
                    </span>
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={manualSquish}
                    onChange={(e) => onChangeManualSquish(Number(e.target.value))}
                    className="studio-slider w-full"
                  />
                </label>

                {activePropMeta.accessoryLabels.length > 0 && (
                  <div className="pt-1.5 border-t border-[#FAF6F0]/8 text-[11px] text-[#C8BEB3] leading-relaxed">
                    <span className="font-semibold text-[#F5D2A8]">
                      {activePropMeta.accessoryLabels.length} Aksesori 3D Aktif:
                    </span>{' '}
                    {activePropMeta.accessoryLabels.join(' · ')}
                  </div>
                )}
              </div>
            )}

            {/* Default Room 3D Furniture & Props — Click to Move / Rotate / Resize / Hide */}
            {defaultRoomItems.length > 0 && (
              <div
                data-testid="default-room-items-bar"
                className="flex flex-col gap-1.5 p-2.5 rounded-lg bg-[#201A16] border border-[#E87A3E]/25"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-[#FAF6F0]">
                    Item Bawaan Ruangan ({defaultRoomItems.length})
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] text-[#8EE2BE] hidden sm:inline">
                      Klik / geser langsung di panggung
                    </span>
                    {Object.keys(defaultItemOverrides).length > 0 && (
                      <button
                        type="button"
                        data-testid="btn-reset-default-items"
                        onClick={onResetAllDefaultItems}
                        className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#2D231C] hover:bg-[#3A2D24] text-[10px] font-medium text-[#F5C595] border border-[#E87A3E]/35 transition-colors"
                      >
                        <RotateCcw className="w-2.5 h-2.5" />
                        <span>Reset Bawaan</span>
                      </button>
                    )}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-1">
                  {defaultRoomItems.map((item) => {
                    const state = resolveDefaultRoomItemState(
                      item,
                      defaultItemOverrides[item.id],
                    );
                    const isSel = selectedDefaultItemId === item.id;
                    const isModified = Boolean(defaultItemOverrides[item.id]);
                    return (
                      <div
                        key={item.id}
                        className={`inline-flex items-center rounded-md border text-[10px] font-medium transition-colors ${
                          state.hidden
                            ? 'bg-[#191512] text-[#8E8377] border-[#FAF6F0]/10 opacity-75'
                            : isSel
                              ? 'bg-[#E87A3E] text-[#181411] border-[#E87A3E]'
                              : isModified
                                ? 'bg-[#2E241C] text-[#F8DFC6] border-[#E87A3E]/55 hover:border-[#E87A3E]'
                                : 'bg-[#2A231E] text-[#E9DFD3] border-[#FAF6F0]/12 hover:border-[#E87A3E]/60'
                        }`}
                      >
                        <button
                          type="button"
                          data-testid={`default-item-chip-${item.id}`}
                          onClick={() => onSelectDefaultItem(isSel ? null : item.id)}
                          aria-pressed={isSel}
                          className="inline-flex items-center gap-1.5 pl-2 pr-1.5 py-0.5"
                        >
                          <span className={state.hidden ? 'line-through' : ''}>
                            {item.label}
                          </span>
                          {!state.hidden && (
                            <span
                              className={`font-mono-tabular text-[9px] ${
                                isSel ? 'text-[#181411]/75' : 'text-[#A69B8F]'
                              }`}
                            >
                              {radToDisplayDeg(state.rotY)}° · {state.scale.toFixed(1)}×
                            </span>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleDefaultItemHidden(item.id)}
                          title={state.hidden ? `Tampilkan ${item.label}` : `Sembunyikan ${item.label}`}
                          aria-label={state.hidden ? `Tampilkan ${item.label}` : `Sembunyikan ${item.label}`}
                          className={`px-1 py-0.5 border-l ${
                            isSel
                              ? 'border-black/15 hover:bg-black/10 text-[#181411]'
                              : 'border-[#FAF6F0]/10 hover:text-[#FAF6F0] text-[#A69B8F]'
                          }`}
                        >
                          {state.hidden ? (
                            <Eye className="w-3 h-3" />
                          ) : (
                            <EyeOff className="w-3 h-3" />
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Custom Image Upload / URL */}
            <div className="flex items-center gap-1.5 pt-0.5">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-2 md:px-2.5 md:py-1.5 rounded-md bg-[#241E1A] hover:bg-[#332B25] text-xs text-[#FAF6F0] border border-[#FAF6F0]/12 whitespace-nowrap shrink-0"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Unggah</span>
              </button>
              <form onSubmit={handleBgFormSubmit} className="flex gap-1 flex-1 min-w-0">
                <input
                  type="text"
                  value={urlDraft}
                  onChange={(e) => setUrlDraft(e.target.value)}
                  placeholder="URL gambar latar..."
                  aria-label="URL gambar latar belakang"
                  className="flex-1 min-w-0 px-2.5 py-2 md:px-2 md:py-1.5 rounded-md bg-[#120F0D] border border-[#FAF6F0]/12 text-xs text-[#FAF6F0] placeholder:text-[#84796E] focus:outline-none focus:border-[#E87A3E]"
                />
                <button
                  type="submit"
                  className="px-3 py-2 md:px-2.5 md:py-1.5 rounded-md bg-[#2A231E] hover:bg-[#362D27] text-xs font-medium text-[#E9DFD3] border border-[#FAF6F0]/12 whitespace-nowrap shrink-0"
                >
                  Pakai
                </button>
              </form>
              <button
                type="button"
                onClick={() => onChangeBgFit(bgFit === 'cover' ? 'contain' : 'cover')}
                className="px-2.5 py-2 md:px-2 md:py-1.5 rounded-md bg-[#241E1A] hover:bg-[#332B25] text-xs text-[#D8CEC2] border border-[#FAF6F0]/12 whitespace-nowrap shrink-0"
              >
                {bgFit === 'cover' ? 'Penuh' : 'Utuh'}
              </button>
            </div>
          </div>

          {/* Right: Camera Mode, Lens, Color, Line Art, Shadow & Extra Props */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Camera className="w-3.5 h-3.5 text-[#B8ADA0]" />
                <span className="text-xs font-semibold text-[#FAF6F0]">Kamera, Lensa & Gaya</span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <div className="flex items-center gap-1 bg-[#120F0D] p-0.5 rounded-md border border-[#FAF6F0]/10">
                  <button
                    type="button"
                    onClick={() => onChangeRenderStyle('flat2d')}
                    className={`px-2.5 py-1 md:px-2 md:py-0.5 rounded text-xs md:text-[11px] font-medium whitespace-nowrap ${
                      renderStyle === 'flat2d'
                        ? 'bg-[#FAF6F0] text-[#181411]'
                        : 'text-[#9B8F83] hover:text-[#FAF6F0]'
                    }`}
                  >
                    2D Flat
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeRenderStyle('soft3d')}
                    className={`px-2.5 py-1 md:px-2 md:py-0.5 rounded text-xs md:text-[11px] font-medium whitespace-nowrap ${
                      renderStyle === 'soft3d'
                        ? 'bg-[#FAF6F0] text-[#181411]'
                        : 'text-[#9B8F83] hover:text-[#FAF6F0]'
                    }`}
                  >
                    3D Lembut
                  </button>
                  <button
                    type="button"
                    data-testid="dock-style-bing3d"
                    onClick={() => onChangeRenderStyle('bing3d')}
                    title="Gaya Bing 3D — tekstur kain & kayu lembut ala stop-motion tanpa garis tinta"
                    className={`px-2.5 py-1 md:px-2 md:py-0.5 rounded text-xs md:text-[11px] font-medium whitespace-nowrap transition-colors ${
                      renderStyle === 'bing3d'
                        ? 'bg-[#F5B971] text-[#181411] font-semibold'
                        : 'text-[#E8C496] hover:text-[#FAF6F0]'
                    }`}
                  >
                    Bing 3D
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => onChangeColoredLineArt(!coloredLineArt)}
                  disabled={renderStyle === 'bing3d'}
                  aria-pressed={coloredLineArt}
                  title={
                    renderStyle === 'bing3d'
                      ? 'Garis tinta otomatis disembunyikan saat gaya Bing 3D aktif'
                      : 'Sel-Out: garis tepi berwarna hangat mengikuti warna karakter ala Bluey'
                  }
                  className={`px-2.5 py-1 md:px-2 md:py-0.5 rounded text-xs md:text-[11px] font-medium border whitespace-nowrap transition-colors ${
                    renderStyle === 'bing3d'
                      ? 'bg-[#120F0D]/60 text-[#6F655C] border-[#FAF6F0]/8 cursor-not-allowed'
                      : coloredLineArt
                        ? 'bg-[#E8A87C]/20 text-[#F6D5B8] border-[#E8A87C]/45'
                        : 'bg-[#120F0D] text-[#9B8F83] border-[#FAF6F0]/10 hover:text-[#FAF6F0]'
                  }`}
                >
                  {renderStyle === 'bing3d'
                    ? 'Tanpa Outline (Bing)'
                    : coloredLineArt
                      ? 'Garis Warna (Sel-Out)'
                      : 'Tinta Gelap'}
                </button>
              </div>
            </div>

            {/* Camera Mode (Locked 2.5D vs Orbit 3D vs Ruang 360°) + Multi-Shot Actions */}
            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <div className="flex items-center gap-1 bg-[#120F0D] p-0.5 rounded-md border border-[#FAF6F0]/10">
                <button
                  type="button"
                  onClick={() => onChangeCameraMode('locked25d')}
                  className={`px-2.5 py-1.5 md:px-2 md:py-1 rounded text-xs font-medium whitespace-nowrap ${
                    cameraMode === 'locked25d'
                      ? 'bg-[#E87A3E] text-[#181411]'
                      : 'text-[#B8ADA0] hover:text-[#FAF6F0]'
                  }`}
                >
                  Kunci 2.5D
                </button>
                <button
                  type="button"
                  onClick={() => onChangeCameraMode('orbit3d')}
                  className={`px-2.5 py-1.5 md:px-2 md:py-1 rounded text-xs font-medium whitespace-nowrap ${
                    cameraMode === 'orbit3d'
                      ? 'bg-[#FAF6F0] text-[#181411]'
                      : 'text-[#B8ADA0] hover:text-[#FAF6F0]'
                  }`}
                >
                  Orbit 3D
                </button>
                <button
                  type="button"
                  data-testid="dock-mode-panorama360"
                  onClick={() => onChangeCameraMode('panorama360')}
                  className={`px-2.5 py-1.5 md:px-2 md:py-1 rounded text-xs font-semibold whitespace-nowrap ${
                    cameraMode === 'panorama360'
                      ? 'bg-[#76E3A1] text-[#181411]'
                      : 'text-[#9BF0BD] hover:text-[#FAF6F0]'
                  }`}
                >
                  Ruang 360°
                </button>
                <button
                  type="button"
                  data-testid="dock-mode-full3d"
                  onClick={() => onChangeCameraMode('full3d')}
                  className={`px-2.5 py-1.5 md:px-2 md:py-1 rounded text-xs font-semibold whitespace-nowrap ${
                    cameraMode === 'full3d'
                      ? 'bg-[#7CC8FF] text-[#181411]'
                      : 'text-[#A4D8FF] hover:text-[#FAF6F0]'
                  }`}
                >
                  Full 3D
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  aria-pressed={autoShot}
                  onClick={onToggleAutoShot}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 md:py-1 rounded-md text-xs font-medium border transition-colors whitespace-nowrap ${
                    autoShot
                      ? 'bg-[#E87A3E] text-[#181411] border-[#E87A3E] font-semibold'
                      : 'bg-[#241E1A] hover:bg-[#332B25] text-[#E5DBD0] border-[#FAF6F0]/10'
                  }`}
                >
                  <Repeat className="w-3 h-3" />
                  <span>Auto Shot</span>
                </button>
                <button
                  type="button"
                  onClick={onDownloadMultiShotSheet}
                  aria-label="Simpan lembar 4 shot PNG"
                  title="Ekspor lembar 2×2 (Lurus, Zoom Wajah, Dari Atas, Top-Down)"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 md:py-1 rounded-md bg-[#241E1A] hover:bg-[#332B25] text-xs font-medium text-[#E5DBD0] border border-[#FAF6F0]/12 whitespace-nowrap transition-colors"
                >
                  <LayoutGrid className="w-3 h-3 text-[#E87A3E]" />
                  <span>Simpan 4-Shot</span>
                </button>
              </div>
            </div>

            {/* Cinematic Multi-Cut Video Shots (Works in any of the 18 locations) */}
            <div className="space-y-1.5 p-2.5 rounded-lg bg-[#16231C] border border-[#76E3A1]/35">
              <div className="flex items-center justify-between text-[11px] text-[#9BF0BD]">
                <span className="font-semibold">Shot Video Sinematik (Multi-Cut)</span>
                <span className="text-[#B8ADA0]">Berlaku di semua lokasi</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  aria-pressed={activeOneShot === 'ball_chase'}
                  onClick={onToggleBallChaseShot}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold border transition-colors whitespace-nowrap ${
                    activeOneShot === 'ball_chase'
                      ? 'bg-[#76E3A1] text-[#181411] border-[#76E3A1]'
                      : 'bg-[#1D3227] hover:bg-[#264234] text-[#A8F5C5] border-[#76E3A1]/50'
                  }`}
                >
                  <Clapperboard className="w-3.5 h-3.5" />
                  <span>Dikejar Bola (6 Cut)</span>
                </button>
                <button
                  type="button"
                  aria-pressed={activeOneShot === 'bed_toss'}
                  onClick={onToggleBedTossShot}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold border transition-colors whitespace-nowrap ${
                    activeOneShot === 'bed_toss'
                      ? 'bg-[#9BB7F0] text-[#181411] border-[#9BB7F0]'
                      : 'bg-[#1B2538] hover:bg-[#24324C] text-[#C5D8FF] border-[#9BB7F0]/55'
                  }`}
                >
                  <Clapperboard className="w-3.5 h-3.5" />
                  <span>Terbang ke Kasur (5 Cut)</span>
                </button>
                <button
                  type="button"
                  aria-pressed={activeOneShot === 'stairs_to_sofa'}
                  onClick={onToggleStairsOneShot}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium border transition-colors whitespace-nowrap ${
                    activeOneShot === 'stairs_to_sofa'
                      ? 'bg-[#E87A3E] text-[#181411] border-[#E87A3E] font-semibold'
                      : 'bg-[#28201A] hover:bg-[#352A22] text-[#F7B186] border-[#E87A3E]/45'
                  }`}
                >
                  <Clapperboard className="w-3.5 h-3.5" />
                  <span>Tangga → Sofa</span>
                </button>
                <button
                  type="button"
                  aria-pressed={isRecordingVideo || Boolean(renderProgress)}
                  onClick={onToggleRecordVideo}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium border transition-colors whitespace-nowrap ${
                    isRecordingVideo || renderProgress
                      ? 'bg-[#C93B2B] text-[#FAF6F0] border-[#F28B7D] font-semibold'
                      : 'bg-[#221D1A] hover:bg-[#2E2722] text-[#FAF6F0] border-[#FAF6F0]/18'
                  }`}
                >
                  {isRecordingVideo || renderProgress ? (
                    <>
                      <Square className="w-3 h-3 fill-current" />
                      <span>
                        {renderProgress
                          ? `Batal (${renderProgress.percent}%)`
                          : 'Stop Rekam'}
                      </span>
                    </>
                  ) : (
                    <>
                      <Video className="w-3.5 h-3.5 text-[#76E3A1]" />
                      <span>{ffmpegAvailable ? 'Render MP4 (FFmpeg)' : 'Rekam Video (.webm)'}</span>
                    </>
                  )}
                </button>
              </div>
              {ffmpegAvailable && renderConfig && onPatchRenderConfig && (
                <div className="mt-1.5 pt-1.5 border-t border-[#FAF6F0]/10 flex flex-wrap items-center gap-1.5 text-[11px]">
                  <span className="text-[#B8ADA0] font-medium mr-0.5">Output 2D:</span>
                  {onChangeRenderSourceMode && (
                    <div className="inline-flex rounded-md overflow-hidden border border-[#FAF6F0]/12">
                      {(
                        [
                          ['auto', 'Auto'],
                          ['oneshot', 'One-Shot'],
                          ['stage', 'Panggung'],
                        ] as Array<[VideoRenderSourceMode, string]>
                      ).map(([modeId, label]) => (
                        <button
                          key={modeId}
                          type="button"
                          onClick={() => onChangeRenderSourceMode(modeId)}
                          className={`px-2 py-0.5 transition-colors ${
                            renderSourceMode === modeId
                              ? 'bg-[#E87A3E] text-[#181411] font-semibold'
                              : 'bg-[#221D1A] text-[#D8CEC2] hover:bg-[#2E2722]'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  )}
                  <select
                    aria-label="Resolusi render video"
                    value={renderConfig.resolution}
                    onChange={(e) =>
                      onPatchRenderConfig({resolution: e.target.value as VideoResolutionPreset})
                    }
                    className="rounded-md bg-[#221D1A] border border-[#FAF6F0]/14 px-1.5 py-0.5 text-[#FAF6F0] outline-none"
                  >
                    <option value="720p">720p</option>
                    <option value="1080p">1080p</option>
                    <option value="square1080">1:1 (1080)</option>
                    <option value="portrait1080">9:16 (1080)</option>
                  </select>
                  <select
                    aria-label="Frame rate render video"
                    value={renderConfig.fps}
                    onChange={(e) =>
                      onPatchRenderConfig({fps: Number(e.target.value) as 24 | 30 | 60})
                    }
                    className="rounded-md bg-[#221D1A] border border-[#FAF6F0]/14 px-1.5 py-0.5 text-[#FAF6F0] outline-none"
                  >
                    <option value={24}>24 fps</option>
                    <option value={30}>30 fps</option>
                    <option value={60}>60 fps</option>
                  </select>
                  <select
                    aria-label="Gaya gerak 2D stepped"
                    value={renderConfig.steppedMode}
                    onChange={(e) =>
                      onPatchRenderConfig({steppedMode: e.target.value as SteppedMotionMode})
                    }
                    className="rounded-md bg-[#221D1A] border border-[#FAF6F0]/14 px-1.5 py-0.5 text-[#FAF6F0] outline-none"
                  >
                    <option value="characters">2D On-Twos (Karakter 12fps)</option>
                    <option value="full">2D Limited (Full 12fps)</option>
                    <option value="off">Halus (Penuh)</option>
                  </select>
                  <select
                    aria-label="Format kualitas frame"
                    value={renderConfig.quality}
                    onChange={(e) =>
                      onPatchRenderConfig({quality: e.target.value as VideoRenderQualityPreset})
                    }
                    className="rounded-md bg-[#221D1A] border border-[#FAF6F0]/14 px-1.5 py-0.5 text-[#FAF6F0] outline-none"
                  >
                    <option value="production">H.264 Tinggi</option>
                    <option value="lossless_2d">2D Crisp (PNG)</option>
                    <option value="draft">Cepat (Draft)</option>
                  </select>
                </div>
              )}
            </div>

            {/* Full Bluey Multi-Shot Grid (Straight/Zoom 2.5D + High/Top-Down/Low/3-4 3D) */}
            <div className="space-y-1.5 p-2 rounded-lg bg-[#201B17] border border-[#FAF6F0]/10">
              <div className="flex items-center justify-between text-[11px] text-[#B8ADA0]">
                <span>Shot Lurus &amp; Zoom (2.5D)</span>
                <span className="font-mono-tabular text-[#8E8378]">Tombol 1–5</span>
              </div>
              <div className="flex flex-wrap gap-1">
                {SHOT_PRESETS.filter((s) => s.category === 'straight25d').map((shot) => {
                  const isActive = activeShot === shot.id;
                  return (
                    <button
                      key={shot.id}
                      type="button"
                      aria-pressed={isActive}
                      title={`${shot.description} (Tombol ${shot.shortcut})`}
                      onClick={() => onSelectCameraPreset(shot.id)}
                      className={`px-2.5 py-1.5 md:px-2 md:py-1 rounded-md text-xs font-medium border transition-colors whitespace-nowrap ${
                        isActive
                          ? 'bg-[#E87A3E] text-[#181411] border-[#E87A3E] font-semibold'
                          : 'bg-[#28221D] hover:bg-[#352D27] text-[#E5DBD0] border-[#FAF6F0]/10'
                      }`}
                    >
                      {shot.label}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between text-[11px] text-[#B8ADA0] pt-1">
                <span>Shot Sudut 3D (Atas · Top-Down · Bawah)</span>
                <span className="font-mono-tabular text-[#8E8378]">Tombol 6–9</span>
              </div>
              <div className="flex flex-wrap gap-1">
                {SHOT_PRESETS.filter((s) => s.category === 'angle3d').map((shot) => {
                  const isActive = activeShot === shot.id;
                  return (
                    <button
                      key={shot.id}
                      type="button"
                      aria-pressed={isActive}
                      title={`${shot.description} (Tombol ${shot.shortcut})`}
                      onClick={() => onSelectCameraPreset(shot.id)}
                      className={`px-2.5 py-1.5 md:px-2 md:py-1 rounded-md text-xs font-medium border transition-colors whitespace-nowrap ${
                        isActive
                          ? 'bg-[#FAF6F0] text-[#181411] border-[#FAF6F0] font-semibold'
                          : 'bg-[#28221D] hover:bg-[#352D27] text-[#E5DBD0] border-[#FAF6F0]/10'
                      }`}
                    >
                      {shot.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Lens Focal Length (50/85/150mm) + Color Management (Standard / ACES) */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1 bg-[#120F0D] p-0.5 rounded-md border border-[#FAF6F0]/10">
                <span className="px-1.5 text-[11px] text-[#9B8F83]">Lensa</span>
                {LENS_OPTIONS.map((mm) => (
                  <button
                    key={mm}
                    type="button"
                    onClick={() => onChangeCameraLensMm(mm)}
                    className={`px-2.5 py-1.5 md:px-2 md:py-1 rounded text-xs font-mono-tabular font-medium whitespace-nowrap ${
                      cameraLensMm === mm
                        ? 'bg-[#E87A3E] text-[#181411]'
                        : 'text-[#B8ADA0] hover:text-[#FAF6F0]'
                    }`}
                  >
                    {mm}mm
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1 bg-[#120F0D] p-0.5 rounded-md border border-[#FAF6F0]/10">
                <span className="px-1.5 text-[11px] text-[#9B8F83]">Warna</span>
                <button
                  type="button"
                  onClick={() => onChangeColorManagement('standard')}
                  className={`px-2.5 py-1.5 md:px-2 md:py-1 rounded text-xs font-medium whitespace-nowrap ${
                    colorManagement === 'standard'
                      ? 'bg-[#FAF6F0] text-[#181411]'
                      : 'text-[#B8ADA0] hover:text-[#FAF6F0]'
                  }`}
                >
                  Standard
                </button>
                <button
                  type="button"
                  onClick={() => onChangeColorManagement('aces')}
                  className={`px-2.5 py-1.5 md:px-2 md:py-1 rounded text-xs font-medium whitespace-nowrap ${
                    colorManagement === 'aces'
                      ? 'bg-[#FAF6F0] text-[#181411]'
                      : 'text-[#B8ADA0] hover:text-[#FAF6F0]'
                  }`}
                >
                  ACES
                </button>
              </div>
            </div>

            {/* Time-of-Day Scenario Switcher: Pagi / Siang / Sore / Malam */}
            <div
              data-testid="time-of-day-panel"
              className="space-y-2 p-2.5 rounded-lg bg-[#1D1A21] border border-[#8FA8E8]/28"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <Sun className="w-3.5 h-3.5 text-[#F5C56B]" />
                  <span className="text-xs font-semibold text-[#FAF6F0]">
                    Skenario Waktu (Pagi · Siang · Sore · Malam)
                  </span>
                </div>
                <span className="text-[11px] text-[#B8C4E0]">
                  {isRoomOutdoor ? 'Mode Luar Ruangan (Langit & Bulan)' : 'Mode Dalam Ruangan (Lampu Hangat)'}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {TIME_OF_DAY_SCENARIOS.map((sc) => {
                  const active = timeOfDay.id === sc.id;
                  const Icon =
                    sc.id === 'morning'
                      ? Sunrise
                      : sc.id === 'noon'
                        ? Sun
                        : sc.id === 'afternoon'
                          ? Sunset
                          : Moon;
                  return (
                    <button
                      key={sc.id}
                      type="button"
                      data-testid={`dock-tod-${sc.id}`}
                      aria-pressed={active}
                      title={sc.description}
                      onClick={() => onSelectTimeOfDay(sc.id)}
                      className={`group flex flex-col gap-1 p-2 rounded-md border text-left transition-all ${
                        active
                          ? 'bg-[#2B2733] border-[#F5C56B] text-[#FAF6F0]'
                          : 'bg-[#17141A] hover:bg-[#231F29] border-[#FAF6F0]/10 text-[#D8CEC2]'
                      }`}
                    >
                      <div
                        className="h-2.5 w-full rounded-sm border border-[#181411]/30"
                        style={{backgroundImage: sc.skyGradientCss}}
                        aria-hidden="true"
                      />
                      <div className="flex items-center justify-between gap-1">
                        <span className="inline-flex items-center gap-1 text-xs font-semibold">
                          <Icon className="w-3.5 h-3.5 shrink-0" style={{color: sc.accentHex}} />
                          <span>{sc.shortLabel}</span>
                        </span>
                        <span className="font-mono-tabular text-[10px] text-[#9E95A8]">
                          {sc.clockLabel}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2.5 pt-0.5">
                <button
                  type="button"
                  data-testid="toggle-tod-fx"
                  aria-pressed={timeOfDay.fxEnabled}
                  onClick={() => onPatchTimeOfDay({fxEnabled: !timeOfDay.fxEnabled})}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium border transition-colors whitespace-nowrap ${
                    timeOfDay.fxEnabled
                      ? 'bg-[#2C2838] text-[#F5DC9B] border-[#F5C56B]/45'
                      : 'bg-[#151218] text-[#9B8F83] border-[#FAF6F0]/10 hover:text-[#FAF6F0]'
                  }`}
                >
                  <Sparkles className="w-3 h-3" />
                  <span>
                    {timeOfDay.fxEnabled
                      ? isRoomOutdoor
                        ? 'Sinar, Bulan & Bintang: Aktif'
                        : 'Sinar & Lampu Ruangan: Aktif'
                      : 'Efek Langit / Lampu: Mati'}
                  </span>
                </button>

                <label className="flex items-center gap-2 flex-1 min-w-[140px]">
                  <span className="text-[11px] text-[#B8ADA0] whitespace-nowrap">Suasana</span>
                  <input
                    type="range"
                    min={0.4}
                    max={1}
                    step={0.05}
                    value={timeOfDay.strength}
                    onChange={(e) => onPatchTimeOfDay({strength: Number(e.target.value)})}
                    className="studio-slider flex-1"
                  />
                  <span className="font-mono-tabular text-[11px] text-[#E9DFD3] w-8 text-right">
                    {Math.round(timeOfDay.strength * 100)}%
                  </span>
                </label>
              </div>
            </div>

            {/* Draggable Stage Lights (2D Atmospheric Glow + 3D PointLight Sync) */}
            <StageLightsPanel
              settings={stageLights}
              onToggleEnabled={onToggleStageLightsEnabled}
              onToggleHandles={onToggleStageLightHandles}
              onSelectLight={onSelectStageLight}
              onPatchLight={onPatchStageLight}
              onAddLight={onAddStageLight}
              onRemoveLight={onRemoveStageLight}
              onApplyPreset={onApplyStageLightPreset}
            />

            {/* Unified 2D + 3D Color Grading & Harmonisasi Warna */}
            <div
              data-testid="color-grading-panel"
              className="space-y-2 p-2.5 rounded-lg bg-[#201B17] border border-[#E8A87C]/25"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <Palette className="w-3.5 h-3.5 text-[#F5D2A8]" />
                  <span className="text-xs font-semibold text-[#FAF6F0]">
                    Color Grading (Harmonisasi Warna)
                  </span>
                </div>
                <button
                  type="button"
                  data-testid="btn-reset-color-grade"
                  onClick={onResetColorGrade}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#2B241F] hover:bg-[#382F28] text-[11px] text-[#C8BEB3] hover:text-[#FAF6F0] transition-colors"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset</span>
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {COLOR_GRADE_PRESETS.map((preset) => {
                  const active = colorGrade.preset === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      data-testid={`grade-preset-${preset.id}`}
                      aria-pressed={active}
                      title={preset.description}
                      onClick={() => onSelectColorGradePreset(preset.id)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 md:px-2 md:py-1 rounded-md text-xs md:text-[11px] font-medium border transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-[#E87A3E] text-[#181411] border-[#E87A3E] font-semibold'
                          : 'bg-[#28221D] hover:bg-[#352D27] text-[#E5DBD0] border-[#FAF6F0]/10'
                      }`}
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-sm border border-[#181411]/35 shrink-0"
                        style={{backgroundColor: preset.swatchHex}}
                        aria-hidden="true"
                      />
                      <span>{preset.shortLabel}</span>
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-0.5">
                <label className="flex flex-col gap-1">
                  <span className="flex justify-between text-[11px] text-[#B8ADA0]">
                    <span>Kekuatan</span>
                    <span className="font-mono-tabular text-[#E9DFD3]">
                      {Math.round(colorGrade.intensity * 100)}%
                    </span>
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={colorGrade.intensity}
                    disabled={colorGrade.preset === 'natural'}
                    onChange={(e) => onPatchColorGrade({intensity: Number(e.target.value)})}
                    className="studio-slider w-full disabled:opacity-40"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="flex justify-between text-[11px] text-[#B8ADA0]">
                    <span>Hangat / Sejuk</span>
                    <span className="font-mono-tabular text-[#E9DFD3]">
                      {colorGrade.warmth > 0 ? `+${Math.round(colorGrade.warmth * 100)}` : Math.round(colorGrade.warmth * 100)}
                    </span>
                  </span>
                  <input
                    type="range"
                    min={-1}
                    max={1}
                    step={0.05}
                    value={colorGrade.warmth}
                    onChange={(e) => onPatchColorGrade({warmth: Number(e.target.value)})}
                    className="studio-slider w-full"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="flex justify-between text-[11px] text-[#B8ADA0]">
                    <span>Saturasi</span>
                    <span className="font-mono-tabular text-[#E9DFD3]">
                      {Math.round(colorGrade.saturation * 100)}%
                    </span>
                  </span>
                  <input
                    type="range"
                    min={0.6}
                    max={1.4}
                    step={0.05}
                    value={colorGrade.saturation}
                    onChange={(e) => onPatchColorGrade({saturation: Number(e.target.value)})}
                    className="studio-slider w-full"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="flex justify-between text-[11px] text-[#B8ADA0]">
                    <span>Kontras</span>
                    <span className="font-mono-tabular text-[#E9DFD3]">
                      {Math.round(colorGrade.contrast * 100)}%
                    </span>
                  </span>
                  <input
                    type="range"
                    min={0.8}
                    max={1.25}
                    step={0.05}
                    value={colorGrade.contrast}
                    onChange={(e) => onPatchColorGrade({contrast: Number(e.target.value)})}
                    className="studio-slider w-full"
                  />
                </label>

                <label className="flex flex-col gap-1 col-span-2 sm:col-span-2">
                  <span className="flex justify-between text-[11px] text-[#B8ADA0]">
                    <span>Vignette Lembut</span>
                    <span className="font-mono-tabular text-[#E9DFD3]">
                      {Math.round(colorGrade.vignette * 100)}%
                    </span>
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={colorGrade.vignette}
                    onChange={(e) => onPatchColorGrade({vignette: Number(e.target.value)})}
                    className="studio-slider w-full"
                  />
                </label>
              </div>
            </div>

            {/* NPR Outline, Ground Horizon & Blob Shadow Sliders */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 md:gap-2.5">
              <label className="flex flex-col gap-1.5 md:gap-1">
                <span className="flex justify-between text-xs md:text-[11px] text-[#B8ADA0]">
                  <span>Garis Tepi</span>
                  <span className="font-mono-tabular text-[#E9DFD3]">
                    {outlineThickness.toFixed(1)}
                  </span>
                </span>
                <input
                  type="range"
                  min={0}
                  max={3}
                  step={0.1}
                  value={outlineThickness}
                  onChange={(e) => onChangeOutlineThickness(Number(e.target.value))}
                  className="studio-slider w-full"
                />
              </label>

              <label className="flex flex-col gap-1.5 md:gap-1">
                <span className="flex justify-between text-xs md:text-[11px] text-[#B8ADA0]">
                  <span>Tinggi Lantai</span>
                  <span className="font-mono-tabular text-[#E9DFD3]">
                    {groundOffsetY.toFixed(2)}
                  </span>
                </span>
                <input
                  type="range"
                  min={-1.2}
                  max={0.45}
                  step={0.02}
                  value={groundOffsetY}
                  onChange={(e) => onChangeGroundOffsetY(Number(e.target.value))}
                  className="studio-slider w-full"
                />
              </label>

              <label className="flex flex-col gap-1.5 md:gap-1">
                <span className="flex justify-between text-xs md:text-[11px] text-[#B8ADA0]">
                  <span>Bayangan</span>
                  <span className="font-mono-tabular text-[#E9DFD3]">
                    {Math.round(shadowOpacity * 100)}%
                  </span>
                </span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={shadowOpacity}
                  onChange={(e) => onChangeShadowOpacity(Number(e.target.value))}
                  className="studio-slider w-full"
                />
              </label>
            </div>

            {/* 122-Item Interactive Toys & Stage Props Catalog */}
            <div className="flex flex-col gap-2 pt-2 border-t border-[#FAF6F0]/10">
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] font-semibold text-[#FAF6F0]">
                    Katalog Properti & Mainan
                  </span>
                  <span className="px-1.5 py-0.5 rounded bg-[#2A231E] text-[10px] font-mono-tabular text-[#D8CEC2] border border-[#FAF6F0]/10">
                    {STAGE_PROPS.length} item
                  </span>
                  {activeProps.length > 0 && (
                    <span className="px-1.5 py-0.5 rounded bg-[#E87A3E]/20 text-[10px] font-mono-tabular text-[#F6A678] border border-[#E87A3E]/35">
                      {activeProps.length} di panggung
                    </span>
                  )}
                </div>
                {propInstances.length > 0 && (
                  <button
                    type="button"
                    onClick={onClearProps}
                    className="px-2 py-0.5 rounded-md text-[10px] font-medium bg-[#2C211C] text-[#F2B195] border border-[#E87A3E]/30 hover:bg-[#3A2922] transition-colors"
                  >
                    Bersihkan ({propInstances.length})
                  </button>
                )}
              </div>

              {/* Placed Stage Items Selector Chips (Click to Move / Rotate / Resize / Recolor) */}
              {propInstances.length > 0 && (
                <div
                  className="flex flex-col gap-1 p-2 rounded-lg bg-[#201A16] border border-[#FAF6F0]/10"
                  data-testid="placed-props-bar"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-medium text-[#D8CEC2]">
                      Item di Panggung — klik untuk ubah, pindah &amp; putar:
                    </span>
                    <span className="text-[10px] text-[#8EE2BE]">
                      Bisa geser langsung di panggung
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1">
                    {propInstances.map((inst) => {
                      const def = getStagePropDef(inst.propId);
                      const isSel = inst.uid === selectedPropUid;
                      const dotColor =
                        inst.tintHex ??
                        (def ? `#${def.colors.primary.toString(16).padStart(6, '0')}` : '#E87A3E');
                      return (
                        <div
                          key={inst.uid}
                          className={`inline-flex items-center rounded-md border text-[10px] font-medium transition-colors ${
                            isSel
                              ? 'bg-[#E87A3E] text-[#181411] border-[#E87A3E]'
                              : 'bg-[#2A231E] text-[#E9DFD3] border-[#FAF6F0]/12 hover:border-[#E87A3E]/60'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => onSelectPropInstance(isSel ? null : inst.uid)}
                            aria-pressed={isSel}
                            className="inline-flex items-center gap-1.5 pl-2 pr-1.5 py-0.5"
                          >
                            <span
                              className="w-2 h-2 rounded-full border border-black/25 shrink-0"
                              style={{backgroundColor: dotColor}}
                            />
                            <span>{def?.label ?? inst.propId}</span>
                            <span
                              className={`font-mono-tabular text-[9px] ${
                                isSel ? 'text-[#181411]/75' : 'text-[#A69B8F]'
                              }`}
                            >
                              {radToDisplayDeg(inst.rotY)}° · {inst.scale.toFixed(1)}×
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onRemovePropInstance(inst.uid)}
                            aria-label={`Hapus ${def?.label ?? inst.propId}`}
                            className={`px-1 py-0.5 border-l ${
                              isSel
                                ? 'border-black/15 hover:bg-black/10 text-[#181411]'
                                : 'border-[#FAF6F0]/10 hover:text-[#F7B19D] text-[#A69B8F]'
                            }`}
                          >
                            ✕
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Quick Theme Packs */}
              <div className="flex flex-wrap items-center gap-1">
                <span className="text-[10px] text-[#9B8F83] mr-0.5">Paket Cepat:</span>
                {PROP_QUICK_PACKS.map((pack) => (
                  <button
                    key={pack.id}
                    type="button"
                    onClick={() => onApplyPropPack(pack.propIds)}
                    title={pack.description}
                    className="px-2 py-0.5 rounded-md text-[10px] font-medium bg-[#29221D] text-[#E9DFD3] border border-[#FAF6F0]/12 hover:border-[#E87A3E]/60 hover:text-[#FAF6F0] transition-colors whitespace-nowrap"
                  >
                    {pack.label}
                  </button>
                ))}
              </div>

              {/* Search Input */}
              <div className="relative flex items-center">
                <input
                  type="search"
                  value={propQuery}
                  onChange={(e) => setPropQuery(e.target.value)}
                  placeholder={`Cari ${STAGE_PROPS.length} mainan, kue, musik, perabot...`}
                  aria-label="Cari properti dan mainan 3D"
                  className="w-full px-2.5 py-1.5 rounded-md text-xs bg-[#1E1915] text-[#FAF6F0] placeholder-[#8E8377] border border-[#FAF6F0]/12 focus:outline-none focus:border-[#E87A3E]"
                />
                {propQuery && (
                  <button
                    type="button"
                    onClick={() => setPropQuery('')}
                    aria-label="Hapus pencarian properti"
                    className="absolute right-2 text-[10px] text-[#9B8F83] hover:text-[#FAF6F0]"
                  >
                    ✕
                  </button>
                )}
              </div>

              {/* Category Tabs */}
              <div className="flex flex-wrap items-center gap-1">
                {PROP_CATEGORIES.map((cat) => {
                  const isSelected = propCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setPropCategory(cat.id)}
                      aria-pressed={isSelected}
                      className={`px-2 py-0.5 rounded-md text-[10px] font-medium border transition-colors whitespace-nowrap ${
                        isSelected
                          ? 'bg-[#FAF6F0] text-[#181411] border-[#FAF6F0]'
                          : 'bg-[#241E1A] text-[#C8BDB0] border-[#FAF6F0]/10 hover:border-[#FAF6F0]/26'
                      }`}
                    >
                      {cat.label} ({propCategoryCounts[cat.id]})
                    </button>
                  );
                })}
              </div>

              {/* Scrollable Props Grid */}
              <div
                className="max-h-44 overflow-y-auto pr-1 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-1"
                data-testid="props-catalog-grid"
              >
                {filteredStageProps.map((prop) => {
                  const active = activeProps.includes(prop.id);
                  return (
                    <button
                      key={prop.id}
                      type="button"
                      onClick={() => onToggleProp(prop.id)}
                      aria-pressed={active}
                      className={`flex items-center gap-1.5 px-2 py-1 rounded-md text-[11px] font-medium border text-left transition-colors truncate ${
                        active
                          ? 'bg-[#E87A3E] text-[#181411] border-[#E87A3E]'
                          : 'bg-[#241E1A] text-[#D8CEC2] border-[#FAF6F0]/10 hover:border-[#FAF6F0]/26'
                      }`}
                    >
                      <span
                        className="w-2 h-2 rounded-full shrink-0 border border-black/25"
                        style={{backgroundColor: `#${prop.colors.primary.toString(16).padStart(6, '0')}`}}
                      />
                      <span className="truncate">{prop.label}</span>
                    </button>
                  );
                })}
                {filteredStageProps.length === 0 && (
                  <p className="col-span-full text-[11px] text-[#9B8F83] py-2 text-center">
                    Tidak ada properti yang cocok dengan &ldquo;{propQuery}&rdquo;.
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );

  if (embedded) {
    return (
      <section className="studio-embedded-dock" aria-label="Kontrol panggung">
        <div className="flex items-center gap-2 flex-wrap">
          <button type="button" onClick={onTogglePlay} className="studio-small-button">
            {isPlaying ? 'Jeda' : 'Putar'}
          </button>
          <button type="button" onClick={handleSpeedCycle} className="studio-small-button">{playbackSpeed}×</button>
          <button type="button" onClick={onToggleStepped12fps} aria-pressed={stepped12fps}
            className="studio-small-button">12fps {stepped12fps ? 'Aktif' : 'Nonaktif'}</button>
          <span className="text-xs text-[#B8ADA0]">{frameInfo.label}</span>
        </div>
        <input aria-label="Posisi animasi" type="range" min={0} max={Math.max(0.01, telemetry.durationSec)}
          step={0.01} value={Math.min(telemetry.timeSec, telemetry.durationSec)}
          onChange={(e) => onSeek(Number(e.target.value))} className="w-full" />
        <details className="studio-details">
          <summary>Kamera &amp; sudut pandang</summary>
          <div className="flex flex-wrap gap-1 pt-2">
            {roomPovs.map((pov) => <button key={pov.id} type="button" className="studio-small-button"
              aria-pressed={roomPovId === pov.id} onClick={() => onSelectRoomPov(pov.id)}>{pov.shortLabel}</button>)}
            {SHOT_PRESETS.map((shot) => <button key={shot.id} type="button" className="studio-small-button"
              aria-pressed={activeShot === shot.id} onClick={() => onSelectCameraPreset(shot.id)}>{shot.label}</button>)}
            <button type="button" className="studio-small-button" aria-pressed={autoShot} onClick={onToggleAutoShot}>Auto</button>
          </div>
        </details>
        <nav className="grid grid-cols-2 gap-1" aria-label="Bagian kontrol panggung">
          {tabs.map((tab) => <button key={tab.id} type="button" className="studio-small-button"
            aria-pressed={!collapsed && activeTab === tab.id} onClick={() => onSelectTab(tab.id)}>
            {tab.label}
          </button>)}
        </nav>
        {!collapsed && <div className="studio-tab-body">{renderTabBody()}</div>}
      </section>
    );
  }

  return (
    <>
      {/* ================================================================
          MOBILE LAYOUT (< md): Ergonomic Thumb-Zone Bottom Bar + Drawer
         ================================================================ */}
      <div
        className="fixed bottom-0 inset-x-0 z-20 md:hidden flex flex-col pointer-events-none"
        aria-label="Panel kontrol panggung seluler"
      >
        <div className="pointer-events-auto w-full bg-[#181411]/[0.96] border-t border-[#FAF6F0]/15 rounded-t-2xl shadow-[0_-12px_36px_rgba(0,0,0,0.52)] overflow-hidden pb-safe">
          {/* Expandable Bottom Sheet Drawer (Mobile) */}
          {!collapsed && (
            <div className="border-b border-[#FAF6F0]/10">
              {/* Sheet Header + Close Button */}
              <div className="flex items-center justify-between px-4 pt-2.5 pb-2 border-b border-[#FAF6F0]/8">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-xs font-semibold text-[#FAF6F0] whitespace-nowrap">
                    {activeTabMeta.label}
                  </span>
                  <span className="text-[11px] font-mono-tabular text-[#B8ADA0] truncate">
                    {frameInfo.label}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={handleSpeedCycle}
                    className="px-2 py-1 rounded-md bg-[#26201C] text-[11px] font-mono-tabular text-[#E9DFD3] border border-[#FAF6F0]/10"
                  >
                    {playbackSpeed}×
                  </button>
                  <button
                    type="button"
                    onClick={onToggleStepped12fps}
                    aria-pressed={stepped12fps}
                    className={`px-2 py-1 rounded-md text-[11px] font-medium border ${
                      stepped12fps
                        ? 'bg-[#E87A3E]/20 text-[#F7B186] border-[#E87A3E]/60'
                        : 'bg-[#26201C] text-[#B8ADA0] border-[#FAF6F0]/10'
                    }`}
                  >
                    12fps
                  </button>
                  <button
                    type="button"
                    onClick={onToggleCollapse}
                    aria-label="Tutup panel kontrol"
                    className="w-8 h-8 rounded-lg bg-[#26201C] text-[#E9DFD3] inline-flex items-center justify-center border border-[#FAF6F0]/12"
                  >
                    <ChevronDown className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Compact Mobile Timeline Scrubber inside Sheet */}
              <div className="px-4 py-2 bg-[#14100E] border-b border-[#FAF6F0]/8 flex items-center gap-2.5">
                <input
                  type="range"
                  aria-label="Garis waktu animasi"
                  min={0}
                  max={Math.max(0.1, telemetry.durationSec)}
                  step={1 / 24}
                  value={Math.min(telemetry.timeSec, telemetry.durationSec)}
                  onChange={(e) => onSeek(Number(e.target.value))}
                  className="studio-slider flex-1"
                />
                <span className="text-[11px] text-[#B8ADA0] truncate max-w-[130px]">
                  {activeActionDef?.title ?? 'Idle'}
                </span>
              </div>

              {/* Scrollable Sheet Content */}
              <div className="px-3.5 py-3 max-h-[44dvh] overflow-y-auto studio-scroll">
                {renderTabBody()}
              </div>
            </div>
          )}

          {/* 5 Equal-Width Thumb-Zone Mobile Actions */}
          <nav
            aria-label="Navigasi panggung seluler"
            className="grid grid-cols-5 items-stretch px-1.5 pt-1.5 pb-1 gap-1"
          >
            <button
              type="button"
              onClick={onTogglePlay}
              aria-label={isPlaying ? 'Jeda animasi' : 'Putar animasi'}
              className="flex flex-col items-center justify-center gap-0.5 min-h-[48px] rounded-xl bg-[#E87A3E] active:bg-[#D96B30] text-[#181411] font-semibold transition-colors"
            >
              {isPlaying ? (
                <Pause className="w-4 h-4 fill-current" />
              ) : (
                <Play className="w-4 h-4 fill-current ml-0.5" />
              )}
              <span className="text-[10px] leading-tight">{isPlaying ? 'Jeda' : 'Putar'}</span>
            </button>

            {tabs.map((tab) => {
              const isActive = !collapsed && activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  aria-expanded={isActive}
                  onClick={() => onSelectTab(tab.id)}
                  className={`flex flex-col items-center justify-center gap-0.5 min-h-[48px] rounded-xl transition-colors ${
                    isActive
                      ? 'bg-[#FAF6F0] text-[#181411] font-semibold'
                      : 'text-[#C8BEB3] active:bg-[#26201C]'
                  }`}
                >
                  {tab.icon}
                  <span className="text-[10px] leading-tight whitespace-nowrap">
                    {tab.shortLabel}
                  </span>
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      {/* ================================================================
          DESKTOP LAYOUT (>= md): Floating Slim Bar + Integrated Bluey Shot Strip
         ================================================================ */}
      <div
        className="hidden md:flex fixed bottom-3 left-1/2 -translate-x-1/2 z-20 w-[min(1232px,97vw)] pointer-events-none flex-col items-center"
        aria-label="Panel kontrol panggung"
      >
        <div className="pointer-events-auto w-full rounded-xl bg-[#181411]/[0.94] border border-[#FAF6F0]/14 shadow-[0_18px_42px_rgba(0,0,0,0.48)] overflow-hidden">
          {/* Always-visible 1-Tap Bluey POV + Shot Strip */}
          <div
            role="toolbar"
            aria-label="Shot kamera ala Bluey"
            className="flex items-center justify-between gap-1.5 px-2.5 py-1.5 bg-[#130F0D] border-b border-[#FAF6F0]/10"
          >
            <div className="flex items-center gap-1 min-w-0 overflow-x-auto studio-scroll">
              <div
                role="group"
                aria-label="Sudut pandang ruangan (4 POV)"
                className="flex items-center gap-0.5 bg-[#1D1814] p-0.5 rounded-md border border-[#FAF6F0]/12 shrink-0"
              >
                <span
                  className={`px-1 text-[10px] font-semibold uppercase tracking-wide whitespace-nowrap ${
                    cameraMode === 'full3d'
                      ? 'text-[#7CC8FF]'
                      : cameraMode === 'panorama360'
                        ? 'text-[#76E3A1]'
                        : 'text-[#B8ADA0]'
                  }`}
                >
                  {cameraMode === 'full3d'
                    ? 'Full 3D'
                    : cameraMode === 'panorama360'
                      ? '360°'
                      : 'POV'}
                </span>
                {roomPovs.map((pov) => {
                  const isActive = roomPovId === pov.id;
                  return (
                    <button
                      key={pov.id}
                      type="button"
                      data-testid={`pov-btn-${pov.id}`}
                      aria-pressed={isActive}
                      aria-label={`Sudut ${pov.shortLabel} — ${pov.label}`}
                      title={`${pov.shortLabel} · ${pov.label} — ${pov.description} (Tombol V)`}
                      onClick={() => onSelectRoomPov(pov.id)}
                      className={`px-1.5 py-0.5 rounded text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#E87A3E] ${
                        isActive
                          ? 'bg-[#E87A3E] text-[#181411] font-semibold'
                          : 'text-[#D8CEC2] hover:text-[#FAF6F0] hover:bg-[#2A231E]'
                      }`}
                    >
                      {pov.shortLabel}
                    </button>
                  );
                })}
              </div>

              <span className="w-px h-3.5 bg-[#FAF6F0]/15 mx-0.5 shrink-0" aria-hidden="true" />

              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#B8ADA0] whitespace-nowrap shrink-0">
                <Clapperboard className="w-3 h-3 text-[#E87A3E]" />
                <span>Shot</span>
              </span>

              <div className="flex items-center gap-0.5 shrink-0">
                {SHOT_PRESETS.filter((s) => s.category === 'straight25d').map((shot) => {
                  const isActive = activeShot === shot.id;
                  return (
                    <button
                      key={shot.id}
                      type="button"
                      aria-pressed={isActive}
                      aria-label={`Shot ${shot.label}`}
                      title={`${shot.description} (Tombol ${shot.shortcut})`}
                      onClick={() => onSelectCameraPreset(shot.id)}
                      className={`px-1.5 py-1 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#E87A3E] ${
                        isActive
                          ? 'bg-[#E87A3E] text-[#181411] font-semibold'
                          : 'text-[#D8CEC2] hover:text-[#FAF6F0] hover:bg-[#26201C]'
                      }`}
                    >
                      {shot.shortLabel}
                    </button>
                  );
                })}
              </div>

              <span className="w-px h-3.5 bg-[#FAF6F0]/15 mx-0.5 shrink-0" aria-hidden="true" />

              <div className="flex items-center gap-0.5 shrink-0">
                {SHOT_PRESETS.filter((s) => s.category === 'angle3d').map((shot) => {
                  const isActive = activeShot === shot.id;
                  return (
                    <button
                      key={shot.id}
                      type="button"
                      aria-pressed={isActive}
                      aria-label={`Shot ${shot.label}`}
                      title={`${shot.description} (Tombol ${shot.shortcut})`}
                      onClick={() => onSelectCameraPreset(shot.id)}
                      className={`px-1.5 py-1 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#E87A3E] ${
                        isActive
                          ? 'bg-[#FAF6F0] text-[#181411] font-semibold'
                          : 'text-[#D8CEC2] hover:text-[#FAF6F0] hover:bg-[#26201C]'
                      }`}
                    >
                      {shot.shortLabel}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                aria-pressed={activeOneShot === 'ball_chase'}
                aria-label="Putar Shot Dikejar Bola di lokasi ini"
                onClick={onToggleBallChaseShot}
                title="Adegan multi-cut ala Yoga Ball Bluey (6 shot otomatis di lokasi saat ini)"
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium border transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#76E3A1] ${
                  activeOneShot === 'ball_chase'
                    ? 'bg-[#76E3A1] text-[#181411] border-[#76E3A1] font-semibold'
                    : 'bg-[#192820] text-[#9BF0BD] hover:text-[#FAF6F0] hover:bg-[#23382C] border-[#76E3A1]/45'
                }`}
              >
                <Video className="w-3 h-3" />
                <span>Dikejar Bola</span>
              </button>

              <button
                type="button"
                aria-pressed={activeOneShot === 'bed_toss'}
                aria-label="Putar Shot Terbang ke Kasur"
                onClick={onToggleBedTossShot}
                title="Adegan lempar ke kasur 5 kamera (Kursi putar, Medium Scoop, Plafon Miring & Mendarat Empuk)"
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium border transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#9BB7F0] ${
                  activeOneShot === 'bed_toss'
                    ? 'bg-[#9BB7F0] text-[#181411] border-[#9BB7F0] font-semibold'
                    : 'bg-[#1B2538] text-[#C5D8FF] hover:text-[#FAF6F0] hover:bg-[#24324C] border-[#9BB7F0]/50'
                }`}
              >
                <Clapperboard className="w-3 h-3" />
                <span>Terbang Kasur</span>
              </button>

              <button
                type="button"
                aria-pressed={activeOneShot === 'stairs_to_sofa'}
                aria-label="Putar 1-Shot Turun Tangga ke Sofa"
                onClick={onToggleStairsOneShot}
                title="Adegan 1-shot sinematik: turun tangga, jalan ke sofa, lompat duduk & ekspresi wajah"
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium border transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#E87A3E] ${
                  activeOneShot === 'stairs_to_sofa'
                    ? 'bg-[#E87A3E] text-[#181411] border-[#E87A3E] font-semibold'
                    : 'bg-[#2A2019] text-[#F7B186] hover:text-[#FAF6F0] hover:bg-[#38291F] border-[#E87A3E]/45'
                }`}
              >
                <Clapperboard className="w-3 h-3" />
                <span>Tangga→Sofa</span>
              </button>

              <button
                type="button"
                aria-pressed={autoShot}
                onClick={onToggleAutoShot}
                title="Ganti shot kamera secara otomatis bergantian seperti episode Bluey"
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium border transition-colors whitespace-nowrap shrink-0 ${
                  autoShot
                    ? 'bg-[#E87A3E] text-[#181411] border-[#E87A3E] font-semibold'
                    : 'bg-[#221C18] text-[#D8CEC2] hover:text-[#FAF6F0] border-[#FAF6F0]/10'
                }`}
              >
                <Repeat className="w-3 h-3" />
                <span>Auto</span>
              </button>

              <button
                type="button"
                onClick={onDownloadMultiShotSheet}
                aria-label="Simpan lembar 4 shot PNG"
                title="Simpan gambar 4-shot (Lurus, Zoom Wajah, Dari Atas, Top-Down)"
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[#221C18] hover:bg-[#312924] text-[11px] font-medium text-[#E5DBD0] border border-[#FAF6F0]/10 transition-colors whitespace-nowrap shrink-0"
              >
                <LayoutGrid className="w-3 h-3 text-[#E87A3E]" />
                <span>4-Shot</span>
              </button>
            </div>
          </div>

          <div
            className={`flex items-center justify-between gap-2.5 px-3.5 py-2 ${
              collapsed ? '' : 'border-b border-[#FAF6F0]/10'
            }`}
          >
            {/* Compact Playback Bar */}
            <div className="flex items-center gap-2 flex-1 min-w-[210px]">
              <button
                type="button"
                onClick={onTogglePlay}
                aria-label={isPlaying ? 'Jeda animasi' : 'Putar animasi'}
                className="w-8 h-8 rounded-lg bg-[#E87A3E] hover:bg-[#F08950] text-[#181411] inline-flex items-center justify-center shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-[#FAF6F0]"
              >
                {isPlaying ? (
                  <Pause className="w-4 h-4 fill-current" />
                ) : (
                  <Play className="w-4 h-4 fill-current ml-0.5" />
                )}
              </button>

              <div className="flex-1 flex flex-col gap-0.5 min-w-[90px]">
                <input
                  type="range"
                  aria-label="Garis waktu animasi"
                  min={0}
                  max={Math.max(0.1, telemetry.durationSec)}
                  step={1 / 24}
                  value={Math.min(telemetry.timeSec, telemetry.durationSec)}
                  onChange={(e) => onSeek(Number(e.target.value))}
                  className="studio-slider w-full"
                />
                <div className="flex items-center justify-between text-[11px] text-[#B8ADA0]">
                  <span className="truncate max-w-[280px]">
                    {activeOneShot && telemetry.oneShotPhaseLabel
                      ? `${telemetry.oneShotPhaseLabel} · ${telemetry.oneShotExpressionLabel ?? ''}`
                      : activeActionDef?.title ?? selectedActor?.actionName ?? 'Idle'}
                  </span>
                  <span className="font-mono-tabular shrink-0 ml-2 text-[#E9DFD3]">
                    {frameInfo.label}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleSpeedCycle}
                aria-label={`Kecepatan putar ${playbackSpeed}x`}
                className="px-2 py-1.5 rounded-md bg-[#26201C] hover:bg-[#312A24] text-xs font-mono-tabular text-[#E9DFD3] border border-[#FAF6F0]/10 shrink-0 whitespace-nowrap"
              >
                {playbackSpeed}×
              </button>

              <button
                type="button"
                onClick={onToggleStepped12fps}
                aria-pressed={stepped12fps}
                className={`px-2 py-1.5 rounded-md text-xs font-medium border shrink-0 whitespace-nowrap transition-colors ${
                  stepped12fps
                    ? 'bg-[#E87A3E]/20 text-[#F7B186] border-[#E87A3E]/60'
                    : 'bg-[#26201C] text-[#B8ADA0] border-[#FAF6F0]/10 hover:text-[#FAF6F0]'
                }`}
              >
                12fps
              </button>
            </div>

            {/* 4 Navigation Tabs + Quick Expand/Collapse Button */}
            <div className="flex items-center gap-1.5 shrink-0">
              <div
                role="tablist"
                aria-label="Kategori kontrol"
                className="flex items-center gap-1 bg-[#120F0D] p-1 rounded-lg border border-[#FAF6F0]/8"
              >
                {tabs.map((tab) => {
                  const isActive = !collapsed && activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      role="tab"
                      type="button"
                      aria-selected={isActive}
                      onClick={() => onSelectTab(tab.id)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#E87A3E] ${
                        isActive
                          ? 'bg-[#FAF6F0] text-[#181411]'
                          : 'text-[#B8ADA0] hover:text-[#FAF6F0] hover:bg-[#26201C]'
                      }`}
                    >
                      {tab.icon}
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={onToggleCollapse}
                aria-expanded={!collapsed}
                aria-label={collapsed ? 'Buka panel kontrol' : 'Perkecil panel kontrol'}
                title={collapsed ? 'Buka panel kontrol (H)' : 'Perkecil panel kontrol (H)'}
                className="w-8 h-8 rounded-lg bg-[#26201C] hover:bg-[#332B25] border border-[#FAF6F0]/12 text-[#E9DFD3] inline-flex items-center justify-center shrink-0 transition-colors"
              >
                {collapsed ? (
                  <ChevronUp className="w-4 h-4 text-[#E87A3E]" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-[#B8ADA0]" />
                )}
              </button>
            </div>
          </div>

          {!collapsed && (
            <div className="px-4 py-3 max-h-[260px] overflow-y-auto studio-scroll">
              {renderTabBody()}
            </div>
          )}
        </div>
      </div>
    </>
  );
};
