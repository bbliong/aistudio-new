import {createPortal} from 'react-dom';
import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {Box, Camera, ChevronLeft, ChevronRight, Clapperboard, Compass, Download, Lightbulb, Loader2, Lock, Map as MapIcon, Moon, Orbit, Palette, Repeat, RotateCcw, Sparkles, Square, Sun, Sunrise, Sunset, Upload, Video, X} from 'lucide-react';
import {
  ActionClipDef,
  AUTO_SHOT_SEQUENCE,
  CameraLensMm,
  CAST_PRESETS,
  ColorManagementMode,
  FALLBACK_CATALOG_ACTIONS,
  FALLBACK_STUDIO_BACKDROP,
  HALO_BLUEY_MANIFEST_URL,
  HALO_CLIPS_MANIFEST_URL,
  HandShapeName,
  HybridPropMode,
  ROOM_PLATES,
  RoomPlateId,
  SHOT_PRESETS,
  StageCameraMode,
  StagePropId,
} from './studio/catalog';
import {
  CameraPresetId,
  HaloStageEngine,
  PlaybackTelemetry,
  RenderStyleMode,
  StageActorSpec,
  Town3DExplorerState,
} from './studio/HaloStageEngine';
import type {TownLandmarkDef} from './studio/town3dLayout';
import type {RoomPortalAction} from './studio/full3dRoomPortals';
import {isHaloHouseRoom, type HaloHouseCutawayView} from './studio/full3dHaloHouseLayout';
import {Town3DHud} from './components/Town3DHud';
import {RoomDoorNavBar} from './components/RoomDoorNavBar';
import {getOneShotDurationSec, OneShotId} from './studio/oneShotChoreography';
import {
  checkFfmpegRenderCapabilities,
  ClientFfmpegCapabilities,
  DEFAULT_DETERMINISTIC_RENDER_CONFIG,
  DeterministicRenderConfig,
  DeterministicRenderHandle,
  paintDirectorSubtitleOnCanvas,
  RenderProgress,
  StageVideoRecorderHandle,
  startDeterministicVideoRender,
  startStageVideoRecording,
  VideoRenderSourceMode,
} from './studio/stageVideoRecorder';
import {
  clampActorScaleMultiplier,
  clampActorTransform,
  computeDeterministicFrameTimes,
  computeEffectiveActorScale,
  computeStageSlotPosition,
  getCharacterById,
  getPresetMorphWeights,
  Locked25DCropRect,
  parseStudioManifest,
  setMorphWeight,
  shouldSuppressPastelWash,
  SteppedMotionMode,
} from './studio/stageLogic';
import {
  getAdjacentRoomPlate,
  getNextRoomPovId,
  getRoomPlateOrderPosition,
  getRoomPov,
  getRoomPovs,
  RoomPovId,
} from './studio/roomPovs';
import {getActivePovPropMeta} from './studio/povAccessoryCatalog';
import {
  ColorGradePresetId,
  ColorGradeSettings,
  computeColorGradeEffect,
  DEFAULT_COLOR_GRADE_SETTINGS,
} from './studio/colorGrading';
import {isOutdoorRoom, isSkylightGlassRoom} from './studio/roomEnclosureTextures';
import {isFull3DRoomSupported} from './studio/full3dRoomRegistry';
import {
  computeTimeOfDayEffect,
  DEFAULT_TIME_OF_DAY_SETTINGS,
  getNextTimeOfDayId,
  TIME_OF_DAY_SCENARIOS,
  TimeOfDayId,
  TimeOfDaySettings,
} from './studio/timeOfDay';
import {generateTimeOfDayBackgroundUrl} from './studio/skyReplacer';
import {
  applyStageLightPreset,
  createNextStageLight,
  DEFAULT_STAGE_LIGHTS_SETTINGS,
  moveStageLightInList,
  patchStageLightInList,
  StageLightItem,
  StageLightPresetDef,
  StageLightsSettings,
} from './studio/stageLights';
import {
  createPropInstancesFromIds,
  createStagePropInstance,
  duplicatePropInstance,
  resetPropInstanceTransform,
  rotatePropInstanceByDeg,
  StagePropInstance,
  StagePropTransformPatch,
  swapPropInstanceType,
  updatePropInstance,
} from './studio/propTransform';
import {
  DefaultRoomItemInfo,
  DefaultRoomItemOverride,
  DefaultRoomItemPatch,
  getRoomOverrideKey,
  patchDefaultRoomItemOverride,
  resetDefaultRoomItemOverride,
  resolveDefaultRoomItemState,
  rotateDefaultRoomItemByDeg,
} from './studio/defaultRoomItemTransform';
import {ControlDock, DockTabId} from './components/ControlDock';
import {DefaultRoomItemToolbar, PropTransformToolbar} from './components/PropTransformToolbar';
import {StageLightsOverlay} from './components/StageLightsOverlay';
import {StageLightsPanel} from './components/StageLightsPanel';
import {StoryDirectorPanel} from './components/StoryDirectorPanel';
import {TimeOfDayOverlay} from './components/TimeOfDayOverlay';
import {WorldMapModal} from './components/WorldMapModal';
import {
  addBeatToEpisode,
  deleteBeatFromEpisode,
  evaluateStoryDirectorAtTime,
  STORY_EPISODES,
  StoryBeat,
  StoryEpisode,
  updateBeatInEpisode,
} from './studio/storyDirector';
import {StoryAudioPlayer} from './studio/storyAudio';

const EMPTY_DEFAULT_ITEM_OVERRIDES: Record<string, DefaultRoomItemOverride> = {};

let uidSeq = 1;
function nextActorUid(): string {
  uidSeq += 1;
  return `actor_${uidSeq}`;
}

const DEFAULT_ROOM_PLATE = ROOM_PLATES[0]; // living_stairs (Japandi-tropical Halo Modern)

function getSafeStandingSpotForRoom(id: RoomPlateId): {x: number; z: number} {
  switch (id) {
    case 'living_stairs':
    case 'living_sofa':
    case 'bedroom_cozy':
    case 'kitchen_sunny':
    case 'bathroom_pastel':
    case 'playground_sunny':
    case 'gym_pastel':
    case 'pool_sunny':
    case 'studio_sunlit':
      return {x: -0.15, z: -0.25};
    case 'school_classroom':
      return {x: 0.04, z: 0.82};
    case 'hospital_room':
      return {x: -0.36, z: 0.54};
    case 'city_street':
      return {x: -0.82, z: 0.44};
    case 'fire_station':
      return {x: -1.18, z: 0.62};
    case 'police_station':
      return {x: 0.36, z: 0.68};
    case 'bakery_cafe':
      return {x: 0.06, z: 0.78};
    case 'supermarket_mart':
      return {x: -0.02, z: 0.72};
    case 'library_bookshop':
      return {x: 0.14, z: 0.68};
    case 'beach_pier':
      return {x: 0.18, z: 0.56};
    default:
      // All 20 new houses & places place their 3D seat at z = -0.68, so z = 0.44 is clear open foreground
      return {x: -0.14, z: 0.44};
  }
}

function createInitialActors(): StageActorSpec[] {
  const popo = getCharacterById('popo');
  return [
    {
      uid: 'actor_1',
      character: popo,
      actionName: 'AN_Popo_49_present',
      x: -0.15,
      z: -0.25,
      seatY: 0,
      rotY: 0,
      scaleMultiplier: 0.56,
      morphWeights: getPresetMorphWeights('smile'),
      handLeft: 'Buka',
      handRight: 'Buka',
    },
  ];
}

export default function App() {
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const bgStageRef = useRef<HTMLDivElement | null>(null);
  const bgImgRef = useRef<HTMLImageElement | null>(null);
  const engineRef = useRef<HaloStageEngine | null>(null);

  const [actors, setActors] = useState<StageActorSpec[]>(createInitialActors);
  const [selectedActorUid, setSelectedActorUid] = useState<string>('actor_1');
  const [actions, setActions] = useState<ActionClipDef[]>(FALLBACK_CATALOG_ACTIONS);

  // Playback & NPR stage options
  const [isPlaying, setIsPlaying] = useState(true);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const [stepped12fps, setStepped12fps] = useState(false);
  const [renderStyle, setRenderStyle] = useState<RenderStyleMode>('soft3d');
  const [outlineThickness, setOutlineThickness] = useState(1.0);
  const [coloredLineArt, setColoredLineArt] = useState(true);
  const [autoBlink, setAutoBlink] = useState(true);
  const [groundOffsetY, setGroundOffsetY] = useState(DEFAULT_ROOM_PLATE.defaultGroundOffsetY);
  const [shadowOpacity, setShadowOpacity] = useState(0.5);
  const [propInstances, setPropInstances] = useState<StagePropInstance[]>([]);
  const [selectedPropUid, setSelectedPropUid] = useState<string | null>(null);
  const [defaultRoomItems, setDefaultRoomItems] = useState<DefaultRoomItemInfo[]>([]);
  const [defaultItemOverridesByRoom, setDefaultItemOverridesByRoom] = useState<
    Record<string, Record<string, DefaultRoomItemOverride>>
  >({});
  const [selectedDefaultItemId, setSelectedDefaultItemId] = useState<string | null>(null);
  const activeProps = useMemo(
    () => propInstances.map((item) => item.propId),
    [propInstances],
  );
  const selectedPropInstance = useMemo(
    () => propInstances.find((item) => item.uid === selectedPropUid) ?? null,
    [propInstances, selectedPropUid],
  );

  // Hybrid 2.5D Room & Production Settings (Standard color management + 85mm telephoto lens)
  const [roomPlateId, setRoomPlateId] = useState<RoomPlateId>(DEFAULT_ROOM_PLATE.id);
  const [roomPovId, setRoomPovId] = useState<RoomPovId>('front');
  const currentRoomOverrideKey = useMemo(
    () => getRoomOverrideKey(roomPlateId, roomPovId),
    [roomPlateId, roomPovId],
  );
  const activeDefaultItemOverrides =
    defaultItemOverridesByRoom[currentRoomOverrideKey] ?? EMPTY_DEFAULT_ITEM_OVERRIDES;
  const selectedDefaultItemInfo = useMemo(
    () => defaultRoomItems.find((item) => item.id === selectedDefaultItemId) ?? null,
    [defaultRoomItems, selectedDefaultItemId],
  );
  const selectedDefaultItemState = useMemo(
    () =>
      selectedDefaultItemInfo
        ? resolveDefaultRoomItemState(
            selectedDefaultItemInfo,
            activeDefaultItemOverrides[selectedDefaultItemInfo.id],
          )
        : null,
    [activeDefaultItemOverrides, selectedDefaultItemInfo],
  );
  const [hybridPropMode, setHybridPropMode] = useState<HybridPropMode>('hero3d');
  const [manualSquish, setManualSquish] = useState<number>(0);
  const [doorsOpen, setDoorsOpen] = useState<boolean>(false);
  const [colorManagement, setColorManagement] = useState<ColorManagementMode>('standard');
  const [colorGrade, setColorGrade] = useState<ColorGradeSettings>(DEFAULT_COLOR_GRADE_SETTINGS);
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDaySettings>(DEFAULT_TIME_OF_DAY_SETTINGS);
  const [stageLights, setStageLights] = useState<StageLightsSettings>(DEFAULT_STAGE_LIGHTS_SETTINGS);
  const [lightsPopoverOpen, setLightsPopoverOpen] = useState<boolean>(false);
  const [cameraLensMm, setCameraLensMm] = useState<CameraLensMm>(85);
  const [cameraMode, setCameraMode] = useState<StageCameraMode>('full3d');
  const [town3dState, setTown3dState] = useState<Town3DExplorerState>({
    x: 0,
    z: 4.5,
    isMoving: false,
    districtLabel: 'Alun-Alun Kota Halo',
    nearbyLandmark: null,
    nearbyStorybookHouse: null,
    activeStorybookHouse: null,
    activeStorybookRoofOpen: false,
    activeStorybookViewMode: 'interior',
    activeStorybookRooms: [],
    activeStorybookRoomId: null,
    activeStorybookPovId: 'front',
    cameraView: 'follow',
    activityMode: 'walk',
    policeSirenOn: false,
    fireSirenOn: false,
    fireLadderSpin: true,
    vehicleSpeedKmh: 0,
    busCameraMode: 'chase',
    nearbyActivity: null,
    activeDinoAttractionId: null,
    activeDinoAttractionLabel: null,
    inDinoPlayground: false,
  });
  const [haloHouseCutawayView, setHaloHouseCutawayView] =
    useState<HaloHouseCutawayView>('interior');
  const [activeShot, setActiveShot] = useState<CameraPresetId>('full');
  const [autoShot, setAutoShot] = useState<boolean>(false);
  const [activeOneShot, setActiveOneShot] = useState<OneShotId | null>(null);
  const [isRecordingVideo, setIsRecordingVideo] = useState<boolean>(false);
  const videoRecorderRef = useRef<StageVideoRecorderHandle | null>(null);
  const deterministicRenderRef = useRef<DeterministicRenderHandle | null>(null);
  const [ffmpegCaps, setFfmpegCaps] = useState<ClientFfmpegCapabilities | null>(null);
  const [renderConfig, setRenderConfig] = useState<DeterministicRenderConfig>(
    DEFAULT_DETERMINISTIC_RENDER_CONFIG,
  );
  const [renderSourceMode, setRenderSourceMode] = useState<VideoRenderSourceMode>('auto');
  const [renderProgress, setRenderProgress] = useState<RenderProgress | null>(null);
  const [renderToast, setRenderToast] = useState<string | null>(null);
  const recordAutoStopRef = useRef<boolean>(false);
  const [mobileShotsOpen, setMobileShotsOpen] = useState<boolean>(false);
  const [zoomLevel, setZoomLevel] = useState<number>(1);

  // Background image state
  const [primaryBgUrl, setPrimaryBgUrl] = useState<string>(DEFAULT_ROOM_PLATE.url);
  const [usingFallbackBg, setUsingFallbackBg] = useState<boolean>(false);
  const [bgBlockedNotice, setBgBlockedNotice] = useState<boolean>(false);
  const [isDragOverBg, setIsDragOverBg] = useState<boolean>(false);
  const [bgFit, setBgFit] = useState<'cover' | 'contain'>('cover');
  const [transformedBgUrl, setTransformedBgUrl] = useState<string | null>(null);
  const uploadedBlobUrlRef = useRef<string | null>(null);
  const quickBgFileRef = useRef<HTMLInputElement | null>(null);

  // UI state: start compact so the full Hybrid 2.5D room (sofa, coffee table, doors, character) is unobstructed
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [studioPanelOpen, setStudioPanelOpen] = useState(true);
  const [studioPanelHost, setStudioPanelHost] = useState<HTMLDivElement | null>(null);
  const [activeTab, setActiveTab] = useState<DockTabId>('panggung');
  const [worldMapOpen, setWorldMapOpen] = useState(false);

  // Story Director Mode (multi-beat timeline, Indonesian lip-sync, crossfades, eyeline & voice/SFX)
  const [directorOpen, setDirectorOpen] = useState(false);
  const [directorEpisodes, setDirectorEpisodes] = useState<StoryEpisode[]>(() =>
    STORY_EPISODES.map((ep) => ({
      ...ep,
      cast: ep.cast.map((m) => ({...m})),
      beats: ep.beats.map((b) => ({...b, actors: {...b.actors}})),
    })),
  );
  const [directorEpisodeId, setDirectorEpisodeId] = useState<string>(STORY_EPISODES[0].id);
  const [directorTimeSec, setDirectorTimeSec] = useState<number>(0);
  const [directorPlaying, setDirectorPlaying] = useState<boolean>(false);
  const [directorMuted, setDirectorMuted] = useState<boolean>(false);
  const [directorEditorExpanded, setDirectorEditorExpanded] = useState<boolean>(false);
  const storyAudioRef = useRef<StoryAudioPlayer | null>(null);
  const lastDirectorBeatKeyRef = useRef<string>('');
  const directorRecordStopRef = useRef<boolean>(false);

  const [loadingState, setLoadingState] = useState<{loading: boolean; label: string}>({
    loading: true,
    label: 'Menyiapkan panggung Popo...',
  });
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [telemetry, setTelemetry] = useState<PlaybackTelemetry>({
    timeSec: 0,
    durationSec: 4.5,
    clipName: 'AN_Popo_49_present',
    loadedActorCount: 0,
  });

  const activeRoomPlate = useMemo(
    () => ROOM_PLATES.find((r) => r.id === roomPlateId) ?? DEFAULT_ROOM_PLATE,
    [roomPlateId],
  );

  const activeRoomPovs = useMemo(() => getRoomPovs(roomPlateId), [roomPlateId]);
  const activeRoomPov = useMemo(
    () => getRoomPov(roomPlateId, roomPovId),
    [roomPlateId, roomPovId],
  );
  const roomOrderPos = useMemo(() => getRoomPlateOrderPosition(roomPlateId), [roomPlateId]);
  const prevRoomScene = useMemo(() => getAdjacentRoomPlate(roomPlateId, 'prev'), [roomPlateId]);
  const nextRoomScene = useMemo(() => getAdjacentRoomPlate(roomPlateId, 'next'), [roomPlateId]);
  const activePovPropMeta = useMemo(
    () => getActivePovPropMeta(activeRoomPlate, roomPovId),
    [activeRoomPlate, roomPovId],
  );

  const selectedActor = useMemo(
    () => actors.find((a) => a.uid === selectedActorUid) ?? actors[0],
    [actors, selectedActorUid],
  );

  const activeShotDef = useMemo(
    () => SHOT_PRESETS.find((s) => s.id === activeShot) ?? SHOT_PRESETS[1],
    [activeShot],
  );

  const colorGradeEffect = useMemo(() => computeColorGradeEffect(colorGrade), [colorGrade]);
  const suppressPastelWash = shouldSuppressPastelWash(renderStyle, colorGrade.preset);
  const stageColorGrade = useMemo<ColorGradeSettings>(
    () => (suppressPastelWash ? {...colorGrade, preset: 'natural'} : colorGrade),
    [suppressPastelWash, colorGrade],
  );
  const stageGradeEffect = useMemo(
    () => (suppressPastelWash ? computeColorGradeEffect(stageColorGrade) : colorGradeEffect),
    [suppressPastelWash, stageColorGrade, colorGradeEffect],
  );
  const isCurrentRoomOutdoor = useMemo(() => isOutdoorRoom(roomPlateId), [roomPlateId]);
  const timeOfDayEffect = useMemo(
    () => computeTimeOfDayEffect(timeOfDay, isCurrentRoomOutdoor),
    [timeOfDay, isCurrentRoomOutdoor],
  );

  const effectiveBgSrc = usingFallbackBg ? FALLBACK_STUDIO_BACKDROP : primaryBgUrl;
  const displayBgSrc = transformedBgUrl ?? effectiveBgSrc;
  const isSkyReplaced = Boolean(transformedBgUrl);

  // Latest callbacks kept in ref so WebGL engine initializes strictly once
  const activePovPropMetaRef = useRef(activePovPropMeta);
  activePovPropMetaRef.current = activePovPropMeta;

  const bgFitRef = useRef(bgFit);
  bgFitRef.current = bgFit;

  const colorGradeRef = useRef(stageColorGrade);
  colorGradeRef.current = stageColorGrade;

  const timeOfDayRef = useRef(timeOfDay);
  timeOfDayRef.current = timeOfDay;

  const isSkyReplacedRef = useRef(isSkyReplaced);
  isSkyReplacedRef.current = isSkyReplaced;

  const stageLightsRef = useRef(stageLights);
  stageLightsRef.current = stageLights;

  const roomOverrideKeyRef = useRef(currentRoomOverrideKey);
  roomOverrideKeyRef.current = currentRoomOverrideKey;

  const defaultRoomItemsRef = useRef(defaultRoomItems);
  defaultRoomItemsRef.current = defaultRoomItems;

  const cameraModeRef = useRef(cameraMode);
  cameraModeRef.current = cameraMode;

  const roomPlateIdRef = useRef(roomPlateId);
  roomPlateIdRef.current = roomPlateId;

  const roomPovIdRef = useRef(roomPovId);
  roomPovIdRef.current = roomPovId;

  const isCurrentRoomSkylight = useMemo(() => isSkylightGlassRoom(roomPlateId), [roomPlateId]);

  // Real pixel-level sky/window replacement & relighting for Siang / Sore / Malam
  useEffect(() => {
    if (timeOfDay.id === 'morning') {
      setTransformedBgUrl(null);
      return;
    }

    let cancelled = false;
    const probe = new Image();
    if (!effectiveBgSrc.startsWith('data:') && !effectiveBgSrc.startsWith('blob:')) {
      probe.crossOrigin = 'anonymous';
    }

    const runTransform = () => {
      if (cancelled) return;
      const replaced = generateTimeOfDayBackgroundUrl(probe, effectiveBgSrc, {
        timeOfDayId: timeOfDay.id,
        isOutdoor: isCurrentRoomOutdoor,
        allowTopEdgeGlass: isCurrentRoomSkylight,
        fxEnabled: timeOfDay.fxEnabled,
        strength: timeOfDay.strength,
      });
      if (!cancelled) {
        setTransformedBgUrl(replaced);
      }
    };

    probe.onload = runTransform;
    probe.onerror = () => {
      if (!cancelled) setTransformedBgUrl(null);
    };
    probe.src = effectiveBgSrc;
    if (probe.complete && probe.naturalWidth > 0) {
      runTransform();
    }

    return () => {
      cancelled = true;
    };
  }, [
    effectiveBgSrc,
    isCurrentRoomOutdoor,
    isCurrentRoomSkylight,
    timeOfDay.fxEnabled,
    timeOfDay.id,
    timeOfDay.strength,
  ]);

  const syncBgImageLayout = useCallback(() => {
    const imgEl = bgImgRef.current;
    const hostEl = canvasHostRef.current;
    if (!imgEl || !hostEl) return;

    if (bgFitRef.current === 'contain') {
      imgEl.style.width = '100%';
      imgEl.style.height = '100%';
      return;
    }

    const viewW = Math.max(hostEl.clientWidth, 1);
    const viewH = Math.max(hostEl.clientHeight, 1);
    const imgAspect =
      imgEl.naturalWidth > 0 && imgEl.naturalHeight > 0
        ? imgEl.naturalWidth / imgEl.naturalHeight
        : 16 / 9;
    const viewAspect = viewW / viewH;

    if (viewAspect > imgAspect) {
      imgEl.style.width = '100%';
      imgEl.style.height = 'auto';
    } else {
      imgEl.style.width = 'auto';
      imgEl.style.height = '100%';
    }
  }, []);

  useEffect(() => {
    syncBgImageLayout();
  }, [bgFit, effectiveBgSrc, syncBgImageLayout]);

  const engineCallbacksRef = useRef({
    onSelectActor: (uid: string) => setSelectedActorUid(uid),
    onMoveActor: (uid: string, x: number, z: number) => {
      const propMeta = activePovPropMetaRef.current;
      const b = propMeta.seatBounds;
      const insideSofa =
        propMeta.hasProps && x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ;
      setActors((prev) =>
        prev.map((a) =>
          a.uid === uid
            ? {
                ...a,
                x,
                z,
                seatY: insideSofa && (a.seatY ?? 0) > 0.05 ? a.seatY : 0,
              }
            : a,
        ),
      );
    },
    onSelectProp: (uid: string | null) => {
      setSelectedPropUid(uid);
      if (uid) setSelectedDefaultItemId(null);
    },
    onTransformProp: (uid: string, patch: StagePropTransformPatch) => {
      setPropInstances((prev) => updatePropInstance(prev, uid, patch));
    },
    onDefaultItemsChanged: (items: DefaultRoomItemInfo[]) => {
      setDefaultRoomItems(items);
    },
    onSelectDefaultItem: (id: string | null) => {
      setSelectedDefaultItemId(id);
      if (id) setSelectedPropUid(null);
    },
    onTransformDefaultItem: (id: string, patch: DefaultRoomItemPatch) => {
      const info = defaultRoomItemsRef.current.find((item) => item.id === id);
      if (!info) return;
      const roomKey = roomOverrideKeyRef.current;
      setDefaultItemOverridesByRoom((prev) => ({
        ...prev,
        [roomKey]: patchDefaultRoomItemOverride(prev[roomKey] ?? {}, info, patch),
      }));
    },
    onTelemetry: (t: PlaybackTelemetry) => setTelemetry(t),
    onLoadingState: (loading: boolean, label: string) => setLoadingState({loading, label}),
    onError: (msg: string | null) => setErrorMessage(msg),
    onViewportTransform: (crop: Locked25DCropRect) => {
      syncBgImageLayout();
      const stageEl = bgStageRef.current;
      if (stageEl) {
        if (Math.abs(crop.zoom - 1) <= 0.0005) {
          stageEl.style.transform = 'none';
        } else {
          stageEl.style.transform = `translate3d(${crop.cssTranslateX}px, ${crop.cssTranslateY}px, 0) scale(${crop.zoom})`;
        }
      }
      const rounded = Math.round(crop.zoom * 100) / 100;
      setZoomLevel((prev) => (Math.abs(prev - rounded) >= 0.02 ? rounded : prev));
    },
    onCameraModeChange: (mode: StageCameraMode) => setCameraMode(mode),
    onPanoramaPovChange: (povId: RoomPovId) => setRoomPovId(povId),
    onOneShotComplete: () => {
      if (recordAutoStopRef.current && videoRecorderRef.current?.isRecording()) {
        recordAutoStopRef.current = false;
        videoRecorderRef.current.stop();
      }
    },
    onTown3DStateChange: (nextState: Town3DExplorerState) => {
      setTown3dState(nextState);
    },
    onTown3DEnterLandmark: (landmark: TownLandmarkDef) => {
      const targetRoomId = landmark.roomIds[0];
      if (!targetRoomId) return;
      const plate = ROOM_PLATES.find((r) => r.id === targetRoomId);
      if (plate) {
        const frontPov = getRoomPov(plate.id, 'front');
        setRoomPlateId(plate.id);
        setRoomPovId('front');
        setPrimaryBgUrl(frontPov.url);
        setUsingFallbackBg(false);
        setBgBlockedNotice(false);
        setGroundOffsetY(plate.defaultGroundOffsetY);
      }
      setActiveOneShot(null);
      setSelectedDefaultItemId(null);
      setCameraMode('full3d');
    },
    onRoomPortalActivate: (portal: RoomPortalAction) => {
      if (portal.kind === 'exit_town3d') {
        setActiveOneShot(null);
        setSelectedDefaultItemId(null);
        setCameraMode('town3d');
        return;
      }
      if (portal.kind === 'switch_room' && portal.targetRoomId) {
        const plate = ROOM_PLATES.find((r) => r.id === portal.targetRoomId);
        if (plate) {
          const frontPov = getRoomPov(plate.id, 'front');
          setRoomPlateId(plate.id);
          setRoomPovId('front');
          setPrimaryBgUrl(frontPov.url);
          setUsingFallbackBg(false);
          setBgBlockedNotice(false);
          setGroundOffsetY(plate.defaultGroundOffsetY);
        }
        setActiveOneShot(null);
        setSelectedDefaultItemId(null);
        setCameraMode('full3d');
      }
    },
    onHaloHouseStateChange: (nextRoomId: RoomPlateId, nextView: HaloHouseCutawayView) => {
      setRoomPlateId((prev) => (prev === nextRoomId ? prev : nextRoomId));
      setHaloHouseCutawayView((prev) => (prev === nextView ? prev : nextView));
    },
  });

  // Load live v2 manifest JSON + 80 Bluey showcase manifest from local studio assets
  useEffect(() => {
    let active = true;
    Promise.all([
      fetch(HALO_CLIPS_MANIFEST_URL).then((res) => (res.ok ? res.json() : null)),
      fetch(HALO_BLUEY_MANIFEST_URL)
        .then((res) => (res.ok ? res.json() : null))
        .catch(() => null),
    ])
      .then(([manifestJson, blueyJson]) => {
        if (!active || !manifestJson) return;
        setActions(parseStudioManifest(manifestJson, FALLBACK_CATALOG_ACTIONS, blueyJson));
      })
      .catch(() => {
        // Fallback catalog already contains core actions
      });
    return () => {
      active = false;
    };
  }, []);

  // Mount Three.js engine once
  useEffect(() => {
    const host = canvasHostRef.current;
    if (!host) return;

    const engine = new HaloStageEngine(
      host,
      {
        renderStyle: 'soft3d',
        outlineThickness: 1.0,
        coloredLineArt: true,
        stepped12fps: false,
        isPlaying: true,
        playbackSpeed: 1,
        autoBlink: true,
        groundOffsetY: DEFAULT_ROOM_PLATE.defaultGroundOffsetY,
        shadowOpacity: 0.5,
        activeProps: [],
        propInstances: [],
        selectedPropUid: null,
        defaultItemOverrides: EMPTY_DEFAULT_ITEM_OVERRIDES,
        selectedDefaultItemId: null,
        roomPlateId: DEFAULT_ROOM_PLATE.id,
        roomPovId: 'front',
        bgImageUrl: DEFAULT_ROOM_PLATE.url,
        bgFit: 'cover',
        hybridPropMode: 'hero3d',
        manualSquish: 0,
        doorsOpen: false,
        colorManagement: 'standard',
        cameraLensMm: 85,
        cameraMode: 'full3d',
        timeOfDay: DEFAULT_TIME_OF_DAY_SETTINGS,
        stageLights: DEFAULT_STAGE_LIGHTS_SETTINGS,
      },
      {
        onSelectActor: (uid) => engineCallbacksRef.current.onSelectActor(uid),
        onMoveActor: (uid, x, z) => engineCallbacksRef.current.onMoveActor(uid, x, z),
        onSelectProp: (uid) => engineCallbacksRef.current.onSelectProp(uid),
        onTransformProp: (uid, patch) => engineCallbacksRef.current.onTransformProp(uid, patch),
        onDefaultItemsChanged: (items) => engineCallbacksRef.current.onDefaultItemsChanged(items),
        onSelectDefaultItem: (id) => engineCallbacksRef.current.onSelectDefaultItem(id),
        onTransformDefaultItem: (id, patch) =>
          engineCallbacksRef.current.onTransformDefaultItem(id, patch),
        onTelemetry: (t) => engineCallbacksRef.current.onTelemetry(t),
        onLoadingState: (l, lbl) => engineCallbacksRef.current.onLoadingState(l, lbl),
        onError: (msg) => engineCallbacksRef.current.onError(msg),
        onViewportTransform: (crop) => engineCallbacksRef.current.onViewportTransform(crop),
        onCameraModeChange: (mode) => engineCallbacksRef.current.onCameraModeChange(mode),
        onPanoramaPovChange: (povId) => engineCallbacksRef.current.onPanoramaPovChange(povId),
        onOneShotComplete: () => engineCallbacksRef.current.onOneShotComplete(),
        onTown3DStateChange: (s) => engineCallbacksRef.current.onTown3DStateChange(s),
        onTown3DEnterLandmark: (lm) => engineCallbacksRef.current.onTown3DEnterLandmark(lm),
        onRoomPortalActivate: (p) => engineCallbacksRef.current.onRoomPortalActivate(p),
        onHaloHouseStateChange: (rid, view) =>
          engineCallbacksRef.current.onHaloHouseStateChange(rid, view),
      },
    );

    engineRef.current = engine;
    return () => {
      deterministicRenderRef.current?.cancel();
      deterministicRenderRef.current = null;
      videoRecorderRef.current?.stop();
      videoRecorderRef.current = null;
      engine.dispose();
      engineRef.current = null;
      if (uploadedBlobUrlRef.current) {
        URL.revokeObjectURL(uploadedBlobUrlRef.current);
      }
    };
  }, []);

  // Probe server-side FFmpeg availability once on mount
  useEffect(() => {
    let active = true;
    void checkFfmpegRenderCapabilities().then((caps) => {
      if (active) setFfmpegCaps(caps);
    });
    return () => {
      active = false;
    };
  }, []);

  const handlePatchRenderConfig = useCallback((patch: Partial<DeterministicRenderConfig>) => {
    setRenderConfig((prev) => ({...prev, ...patch}));
  }, []);

  const handleCancelRender = useCallback(() => {
    deterministicRenderRef.current?.cancel();
    deterministicRenderRef.current = null;
    setRenderProgress(null);
    setIsRecordingVideo(false);
  }, []);

  // Sync actors with Three.js engine
  useEffect(() => {
    engineRef.current?.syncActors(actors, selectedActorUid);
  }, [actors, selectedActorUid]);

  // Sync stage, render & Hybrid 2.5D options with Three.js engine across all 4 room POVs
  const effectiveHybridPropMode: HybridPropMode = hybridPropMode;

  useEffect(() => {
    engineRef.current?.updateOptions({
      renderStyle,
      outlineThickness,
      coloredLineArt,
      stepped12fps,
      isPlaying,
      playbackSpeed,
      autoBlink,
      groundOffsetY,
      shadowOpacity,
      activeProps,
      propInstances,
      selectedPropUid,
      defaultItemOverrides: activeDefaultItemOverrides,
      selectedDefaultItemId,
      roomPlateId,
      roomPovId,
      bgImageUrl: displayBgSrc,
      bgFit,
      hybridPropMode: effectiveHybridPropMode,
      manualSquish,
      doorsOpen,
      colorManagement,
      cameraLensMm,
      cameraMode,
      timeOfDay,
      stageLights,
    });
  }, [
    renderStyle,
    outlineThickness,
    coloredLineArt,
    stepped12fps,
    isPlaying,
    playbackSpeed,
    autoBlink,
    groundOffsetY,
    shadowOpacity,
    activeProps,
    propInstances,
    selectedPropUid,
    activeDefaultItemOverrides,
    selectedDefaultItemId,
    roomPlateId,
    roomPovId,
    displayBgSrc,
    bgFit,
    effectiveHybridPropMode,
    manualSquish,
    doorsOpen,
    colorManagement,
    cameraLensMm,
    cameraMode,
    timeOfDay,
    stageLights,
  ]);

  // Start/stop deterministic 1-shot choreography right after stage options (room & cameraMode) have synced
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    if (activeOneShot) {
      engine.startOneShot(activeOneShot, 0);
    } else {
      engine.stopOneShot(true);
    }
  }, [activeOneShot]);

  // Auto-Cut Director: smoothly cycles through iconic Bluey shots (Straight -> Zoom -> High -> Top-Down -> Low -> 3/4)
  useEffect(() => {
    if (!autoShot) return;
    const timer = window.setInterval(() => {
      setActiveShot((prev) => {
        const idx = AUTO_SHOT_SEQUENCE.indexOf(prev);
        const next = AUTO_SHOT_SEQUENCE[(idx + 1) % AUTO_SHOT_SEQUENCE.length];
        engineRef.current?.setCameraPreset(next);
        return next;
      });
    }, 2800);
    return () => window.clearInterval(timer);
  }, [autoShot]);

  const handleSelectRoomPov = useCallback(
    (povId: RoomPovId) => {
      const pov = getRoomPov(roomPlateId, povId);
      setActiveOneShot((cur) => (cur === 'ball_chase' ? cur : null));
      if (cameraModeRef.current === 'panorama360' || cameraModeRef.current === 'full3d') {
        setRoomPovId(pov.id);
        engineRef.current?.glidePanoramaToPov(pov.id);
        return;
      }
      setSelectedDefaultItemId(null);
      setRoomPovId(pov.id);
      setPrimaryBgUrl(pov.url);
      setUsingFallbackBg(false);
      setBgBlockedNotice(false);
      setDoorsOpen(false);
      setManualSquish(0);
      // Lower any seated actor back onto the open floor when changing POV so they align cleanly with the new angle
      setActors((prev) =>
        prev.map((a) => ((a.seatY ?? 0) > 0.05 ? {...a, seatY: 0} : a)),
      );
    },
    [roomPlateId],
  );

  const handleSelectRoomPlate = useCallback((id: RoomPlateId, targetPovId: RoomPovId = 'front') => {
    const plate = ROOM_PLATES.find((r) => r.id === id);
    if (!plate) return;
    const targetPov = getRoomPov(plate.id, targetPovId);
    setActiveOneShot(null);
    setSelectedDefaultItemId(null);
    setRoomPlateId(plate.id);
    setRoomPovId(targetPov.id);
    setPrimaryBgUrl(targetPov.url);
    setUsingFallbackBg(false);
    setBgBlockedNotice(false);
    setGroundOffsetY(plate.defaultGroundOffsetY);
    setDoorsOpen(false);
    setManualSquish(0);
    // Keep actors cleanly grounded on the newly chosen room's open floor (or aligned to the active POV seat if already seated)
    const stayingInFull3D =
      cameraModeRef.current === 'full3d' && isFull3DRoomSupported(plate.id);
    const safeStand = getSafeStandingSpotForRoom(plate.id);
    const targetPropMeta = getActivePovPropMeta(plate, targetPov.id);
    setActors((prev) =>
      prev.map((a, idx) => {
        if (stayingInFull3D) {
          return {
            ...a,
            x: idx === 0 ? 0.0 : idx * 0.72,
            z: 0.28,
            seatY: 0,
            rotY: 0,
          };
        }
        if ((a.seatY ?? 0) > 0.05 && targetPropMeta.hasProps) {
          const sx = targetPropMeta.seatPosition.x;
          return {
            ...a,
            x: sx,
            z: targetPropMeta.seatPosition.z,
            seatY: targetPropMeta.seatPosition.y,
            rotY:
              targetPov.id === 'front'
                ? plate.id === 'living_stairs'
                  ? -0.18
                  : 0
                : sx < -0.2
                  ? 0.24
                  : sx > 0.2
                    ? -0.24
                    : 0,
          };
        }
        return {
          ...a,
          x: safeStand.x + idx * 0.72,
          z: safeStand.z,
          seatY: 0,
          rotY: 0,
        };
      }),
    );
    setAutoShot(false);
    setActiveShot('full');
    if (cameraModeRef.current === 'full3d' && !isFull3DRoomSupported(plate.id)) {
      setCameraMode('panorama360');
    } else if (cameraModeRef.current !== 'panorama360' && cameraModeRef.current !== 'full3d') {
      engineRef.current?.setCameraPreset('full');
    }
  }, []);

  const handleStepRoomScene = useCallback(
    (direction: 'prev' | 'next') => {
      const target = getAdjacentRoomPlate(roomPlateId, direction);
      handleSelectRoomPlate(target.plate.id, roomPovId);
    },
    [handleSelectRoomPlate, roomPlateId, roomPovId],
  );

  // Keyboard shortcuts: Space (Play/Pause), H (Collapse/Expand Dock), V (Cycle Room POV), Left/Right (Prev/Next Scene), 1-9 (Bluey Camera Shots)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        setIsPlaying((p) => !p);
      } else if (selectedPropUid && (e.key === 'q' || e.key === 'Q') && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        setPropInstances((prev) => rotatePropInstanceByDeg(prev, selectedPropUid, -15));
      } else if (selectedPropUid && (e.key === 'e' || e.key === 'E') && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        setPropInstances((prev) => rotatePropInstanceByDeg(prev, selectedPropUid, 15));
      } else if (selectedPropUid && (e.key === 'Delete' || e.key === 'Backspace')) {
        e.preventDefault();
        setPropInstances((prev) => prev.filter((item) => item.uid !== selectedPropUid));
        setSelectedPropUid(null);
      } else if (
        selectedDefaultItemInfo &&
        (e.key === 'q' || e.key === 'Q') &&
        !e.ctrlKey &&
        !e.metaKey
      ) {
        e.preventDefault();
        setDefaultItemOverridesByRoom((prev) => ({
          ...prev,
          [currentRoomOverrideKey]: rotateDefaultRoomItemByDeg(
            prev[currentRoomOverrideKey] ?? {},
            selectedDefaultItemInfo,
            -15,
          ),
        }));
      } else if (
        selectedDefaultItemInfo &&
        (e.key === 'e' || e.key === 'E') &&
        !e.ctrlKey &&
        !e.metaKey
      ) {
        e.preventDefault();
        setDefaultItemOverridesByRoom((prev) => ({
          ...prev,
          [currentRoomOverrideKey]: rotateDefaultRoomItemByDeg(
            prev[currentRoomOverrideKey] ?? {},
            selectedDefaultItemInfo,
            15,
          ),
        }));
      } else if (
        selectedDefaultItemInfo &&
        (e.key === 'Delete' || e.key === 'Backspace')
      ) {
        e.preventDefault();
        setDefaultItemOverridesByRoom((prev) => ({
          ...prev,
          [currentRoomOverrideKey]: patchDefaultRoomItemOverride(
            prev[currentRoomOverrideKey] ?? {},
            selectedDefaultItemInfo,
            {hidden: true},
          ),
        }));
        setSelectedDefaultItemId(null);
      } else if (e.key === 'h' || e.key === 'H') {
        e.preventDefault();
        setStudioPanelOpen((open) => !open);
      } else if ((e.key === 'v' || e.key === 'V') && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        handleSelectRoomPov(getNextRoomPovId(roomPovId));
      } else if ((e.key === 't' || e.key === 'T') && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        setTimeOfDay((prev) => ({...prev, id: getNextTimeOfDayId(prev.id)}));
      } else if (
        !worldMapOpen &&
        cameraMode !== 'town3d' &&
        !(cameraMode === 'full3d' && isHaloHouseRoom(roomPlateId)) &&
        (e.key === 'ArrowLeft' || e.key === 'ArrowRight') &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey
      ) {
        e.preventDefault();
        handleStepRoomScene(e.key === 'ArrowRight' ? 'next' : 'prev');
      } else if (e.key >= '1' && e.key <= '9' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const shot = SHOT_PRESETS[Number(e.key) - 1];
        if (shot) {
          e.preventDefault();
          setAutoShot(false);
          setActiveShot(shot.id);
          engineRef.current?.setCameraPreset(shot.id);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    cameraMode,
    currentRoomOverrideKey,
    handleSelectRoomPov,
    handleStepRoomScene,
    roomPlateId,
    roomPovId,
    selectedDefaultItemInfo,
    selectedPropUid,
    worldMapOpen,
  ]);

  // Handlers
  const handleSelectTab = useCallback(
    (tab: DockTabId) => {
      if (!dockCollapsed && activeTab === tab) {
        setDockCollapsed(true);
        return;
      }
      setActiveTab(tab);
      setDockCollapsed(false);
    },
    [activeTab, dockCollapsed],
  );

  const handleToggleSitOnSofa = useCallback(() => {
    if (!activePovPropMeta.hasProps) return;
    setActiveOneShot(null);
    const safeStand = getSafeStandingSpotForRoom(activeRoomPlate.id);
    const seatPos = activePovPropMeta.seatPosition;
    const seatRotY =
      roomPovId === 'front'
        ? activeRoomPlate.id === 'living_stairs'
          ? -0.18
          : 0
        : seatPos.x < -0.2
          ? 0.24
          : seatPos.x > 0.2
            ? -0.24
            : 0;
    setActors((prev) =>
      prev.map((a) => {
        if (a.uid !== selectedActorUid) return a;
        const alreadySeated = (a.seatY ?? 0) > 0.05;
        if (alreadySeated) {
          return {
            ...a,
            x: safeStand.x,
            z: safeStand.z,
            seatY: 0,
            rotY: 0,
            actionName:
              a.character.rigType === 'naoki'
                ? 'AN_Naoki_Expressive_192f'
                : 'AN_Popo_49_present',
          };
        }
        return {
          ...a,
          x: seatPos.x,
          z: seatPos.z,
          seatY: seatPos.y,
          rotY: seatRotY,
          actionName:
            a.character.rigType === 'halo_cat' ? 'AN_Popo_seated_answer' : a.actionName,
        };
      }),
    );
    setIsPlaying(true);
  }, [activePovPropMeta, activeRoomPlate.id, roomPovId, selectedActorUid]);

  const handlePulseSofaBounce = useCallback(() => {
    engineRef.current?.pulseSofaBounce();
  }, []);

  const handleSwitchActorCharacter = useCallback((uid: string, characterId: string) => {
    const nextChar = getCharacterById(characterId);
    setActors((prev) =>
      prev.map((a) => {
        if (a.uid !== uid) return a;
        const nextAction =
          nextChar.rigType === 'naoki' && a.actionName === 'AN_Popo_49_present'
            ? 'AN_Naoki_Expressive_192f'
            : nextChar.rigType === 'halo_cat' && a.actionName === 'AN_Naoki_Expressive_192f'
              ? 'AN_Popo_49_present'
              : a.actionName;
        return {
          ...a,
          character: nextChar,
          actionName: nextAction,
        };
      }),
    );
  }, []);

  const handleAddActor = useCallback((characterId: string) => {
    const char = getCharacterById(characterId);
    const uid = nextActorUid();
    setActors((prev) => {
      const slot = computeStageSlotPosition(prev.map((a) => ({x: a.x, z: a.z})));
      const newActor: StageActorSpec = {
        uid,
        character: char,
        actionName: char.rigType === 'naoki' ? 'AN_Naoki_Expressive_192f' : 'AN_Popo_06_sway',
        x: slot.x,
        z: slot.z,
        seatY: 0,
        rotY: slot.rotY,
        scaleMultiplier: 1,
        morphWeights: getPresetMorphWeights('smile'),
        handLeft: 'Buka',
        handRight: 'Buka',
      };
      return [...prev, newActor];
    });
    setSelectedActorUid(uid);
  }, []);

  const handleRemoveActor = useCallback(
    (uid: string) => {
      setActors((prev) => {
        if (prev.length <= 1) return prev;
        const next = prev.filter((a) => a.uid !== uid);
        if (uid === selectedActorUid && next[0]) {
          setSelectedActorUid(next[0].uid);
        }
        return next;
      });
    },
    [selectedActorUid],
  );

  const handleUpdateActorTransform = useCallback(
    (
      uid: string,
      patch: Partial<Pick<StageActorSpec, 'x' | 'z' | 'rotY' | 'scaleMultiplier'>>,
    ) => {
      setActors((prev) =>
        prev.map((a) => {
          if (a.uid !== uid) return a;
          const clamped = clampActorTransform({
            x: patch.x ?? a.x,
            z: patch.z ?? a.z,
            rotY: patch.rotY ?? a.rotY,
          });
          const scaleMultiplier =
            patch.scaleMultiplier !== undefined
              ? clampActorScaleMultiplier(patch.scaleMultiplier)
              : (a.scaleMultiplier ?? 1);
          return {...a, ...clamped, scaleMultiplier};
        }),
      );
    },
    [],
  );

  const handleApplyCastPreset = useCallback((presetId: string) => {
    const preset = CAST_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    const spawned: StageActorSpec[] = preset.actors.map((entry) => ({
      uid: nextActorUid(),
      character: getCharacterById(entry.characterId),
      actionName: entry.action,
      x: entry.x,
      z: entry.z,
      seatY: 0,
      rotY: entry.rotY,
      scaleMultiplier: 1,
      morphWeights: getPresetMorphWeights(entry.expressionId),
      handLeft: entry.handPose,
      handRight: entry.handPose,
    }));
    setActors(spawned);
    if (spawned[0]) {
      setSelectedActorUid(spawned[0].uid);
    }
    engineRef.current?.setCameraPreset('full');
  }, []);

  const handleSelectAction = useCallback(
    (actionName: string) => {
      setActiveOneShot(null);
      setActors((prev) =>
        prev.map((a) => (a.uid === selectedActorUid ? {...a, actionName} : a)),
      );
      setIsPlaying(true);
    },
    [selectedActorUid],
  );

  const handleSeek = useCallback((timeSec: number) => {
    setIsPlaying(false);
    engineRef.current?.seekSelectedActor(timeSec);
    setTelemetry((prev) => ({...prev, timeSec}));
  }, []);

  const handleApplyExpressionPreset = useCallback(
    (presetId: string) => {
      const weights = getPresetMorphWeights(presetId);
      setActors((prev) =>
        prev.map((a) => (a.uid === selectedActorUid ? {...a, morphWeights: weights} : a)),
      );
    },
    [selectedActorUid],
  );

  const handleChangeMorphWeight = useCallback(
    (morphName: string, value: number) => {
      setActors((prev) =>
        prev.map((a) =>
          a.uid === selectedActorUid
            ? {...a, morphWeights: setMorphWeight(a.morphWeights, morphName, value)}
            : a,
        ),
      );
    },
    [selectedActorUid],
  );

  const handleResetMorphs = useCallback(() => {
    setActors((prev) =>
      prev.map((a) =>
        a.uid === selectedActorUid
          ? {...a, morphWeights: {}, handLeft: 'Netral', handRight: 'Netral'}
          : a,
      ),
    );
  }, [selectedActorUid]);

  const handleChangeHandPose = useCallback(
    (side: 'left' | 'right' | 'both', pose: HandShapeName) => {
      setActors((prev) =>
        prev.map((a) => {
          if (a.uid !== selectedActorUid) return a;
          return {
            ...a,
            handLeft: side === 'left' || side === 'both' ? pose : a.handLeft,
            handRight: side === 'right' || side === 'both' ? pose : a.handRight,
          };
        }),
      );
    },
    [selectedActorUid],
  );

  const handleToggleProp = useCallback((propId: StagePropId) => {
    setPropInstances((prev) => {
      const hasType = prev.some((item) => item.propId === propId);
      if (hasType) {
        const remaining = prev.filter((item) => item.propId !== propId);
        setSelectedPropUid((cur) =>
          remaining.some((item) => item.uid === cur) ? cur : remaining[remaining.length - 1]?.uid ?? null,
        );
        return remaining;
      }
      const created = createStagePropInstance(propId, prev.length, prev.length + 1);
      setSelectedPropUid(created.uid);
      return [...prev, created];
    });
  }, []);

  const handleEnableProps = useCallback((propIds: StagePropId[]) => {
    setPropInstances((prev) => {
      const next = [...prev];
      let lastUid: string | null = null;
      for (const propId of propIds) {
        if (!next.some((item) => item.propId === propId)) {
          const created = createStagePropInstance(propId, next.length, next.length + 1);
          next.push(created);
          lastUid = created.uid;
        }
      }
      if (lastUid) setSelectedPropUid(lastUid);
      return next;
    });
  }, []);

  const handleApplyPropPack = useCallback((propIds: readonly StagePropId[]) => {
    const next = createPropInstancesFromIds(propIds);
    setPropInstances(next);
    setSelectedPropUid(next[0]?.uid ?? null);
  }, []);

  const handleClearProps = useCallback(() => {
    setPropInstances([]);
    setSelectedPropUid(null);
  }, []);

  const handleUpdatePropTransform = useCallback((uid: string, patch: StagePropTransformPatch) => {
    setPropInstances((prev) => updatePropInstance(prev, uid, patch));
  }, []);

  const handleRotatePropByDeg = useCallback((uid: string, deltaDeg: number) => {
    setPropInstances((prev) => rotatePropInstanceByDeg(prev, uid, deltaDeg));
  }, []);

  const handleSwapPropType = useCallback((uid: string, nextPropId: StagePropId) => {
    setPropInstances((prev) => swapPropInstanceType(prev, uid, nextPropId));
  }, []);

  const handleDuplicateProp = useCallback((uid: string) => {
    setPropInstances((prev) => {
      const {instances, created} = duplicatePropInstance(prev, uid);
      if (created) setSelectedPropUid(created.uid);
      return instances;
    });
  }, []);

  const handleResetPropTransform = useCallback((uid: string) => {
    setPropInstances((prev) => resetPropInstanceTransform(prev, uid));
  }, []);

  const handleRemovePropInstance = useCallback((uid: string) => {
    setPropInstances((prev) => {
      const remaining = prev.filter((item) => item.uid !== uid);
      setSelectedPropUid((cur) =>
        cur === uid ? (remaining[remaining.length - 1]?.uid ?? null) : cur,
      );
      return remaining;
    });
  }, []);

  const handleSelectPropInstanceFromUi = useCallback((uid: string | null) => {
    setSelectedPropUid(uid);
    if (uid) setSelectedDefaultItemId(null);
  }, []);

  const handleSelectDefaultItemFromUi = useCallback((id: string | null) => {
    setSelectedDefaultItemId(id);
    if (id) setSelectedPropUid(null);
  }, []);

  const handleUpdateDefaultItemTransform = useCallback(
    (id: string, patch: DefaultRoomItemPatch) => {
      const info = defaultRoomItems.find((item) => item.id === id);
      if (!info) return;
      setDefaultItemOverridesByRoom((prev) => ({
        ...prev,
        [currentRoomOverrideKey]: patchDefaultRoomItemOverride(
          prev[currentRoomOverrideKey] ?? {},
          info,
          patch,
        ),
      }));
    },
    [currentRoomOverrideKey, defaultRoomItems],
  );

  const handleRotateDefaultItemByDeg = useCallback(
    (id: string, deltaDeg: number) => {
      const info = defaultRoomItems.find((item) => item.id === id);
      if (!info) return;
      setDefaultItemOverridesByRoom((prev) => ({
        ...prev,
        [currentRoomOverrideKey]: rotateDefaultRoomItemByDeg(
          prev[currentRoomOverrideKey] ?? {},
          info,
          deltaDeg,
        ),
      }));
    },
    [currentRoomOverrideKey, defaultRoomItems],
  );

  const handleToggleDefaultItemHidden = useCallback(
    (id: string) => {
      const info = defaultRoomItems.find((item) => item.id === id);
      if (!info) return;
      setDefaultItemOverridesByRoom((prev) => {
        const roomMap = prev[currentRoomOverrideKey] ?? {};
        const current = resolveDefaultRoomItemState(info, roomMap[id]);
        const nextHidden = !current.hidden;
        if (nextHidden && selectedDefaultItemId === id) {
          setSelectedDefaultItemId(null);
        }
        return {
          ...prev,
          [currentRoomOverrideKey]: patchDefaultRoomItemOverride(roomMap, info, {
            hidden: nextHidden,
          }),
        };
      });
    },
    [currentRoomOverrideKey, defaultRoomItems, selectedDefaultItemId],
  );

  const handleResetDefaultItem = useCallback(
    (id: string) => {
      setDefaultItemOverridesByRoom((prev) => ({
        ...prev,
        [currentRoomOverrideKey]: resetDefaultRoomItemOverride(
          prev[currentRoomOverrideKey] ?? {},
          id,
        ),
      }));
    },
    [currentRoomOverrideKey],
  );

  const handleResetAllDefaultItems = useCallback(() => {
    setDefaultItemOverridesByRoom((prev) => {
      if (!(currentRoomOverrideKey in prev)) return prev;
      const next = {...prev};
      delete next[currentRoomOverrideKey];
      return next;
    });
  }, [currentRoomOverrideKey]);

  const handleSelectCameraPreset = useCallback((preset: CameraPresetId) => {
    setAutoShot(false);
    setActiveShot(preset);
    engineRef.current?.setCameraPreset(preset);
  }, []);

  const handleToggleAutoShot = useCallback(() => {
    setActiveOneShot(null);
    setAutoShot((prev) => {
      const nextOn = !prev;
      if (nextOn) {
        setActiveShot((cur) => {
          const idx = AUTO_SHOT_SEQUENCE.indexOf(cur);
          const nextShot = AUTO_SHOT_SEQUENCE[(idx + 1) % AUTO_SHOT_SEQUENCE.length];
          engineRef.current?.setCameraPreset(nextShot);
          return nextShot;
        });
      }
      return nextOn;
    });
  }, []);

  const handleToggleStairsOneShot = useCallback(() => {
    setActiveOneShot((prev) => {
      const nextId: OneShotId | null = prev === 'stairs_to_sofa' ? null : 'stairs_to_sofa';
      if (nextId) {
        const stairsPlate = ROOM_PLATES.find((r) => r.id === 'living_stairs') ?? DEFAULT_ROOM_PLATE;
        setAutoShot(false);
        setRoomPlateId(stairsPlate.id);
        setRoomPovId('front');
        setPrimaryBgUrl(stairsPlate.url);
        setUsingFallbackBg(false);
        setBgBlockedNotice(false);
        setGroundOffsetY(stairsPlate.defaultGroundOffsetY);
        setHybridPropMode('hero3d');
        setManualSquish(0);
        setDoorsOpen(false);
        setCameraMode('locked25d');
        setActiveShot('full');
        setIsPlaying(true);
      } else {
        setActiveShot('full');
        engineRef.current?.reset25DZoom();
      }
      return nextId;
    });
  }, []);

  const handleToggleBallChaseShot = useCallback(() => {
    setActiveOneShot((prev) => {
      const nextId: OneShotId | null = prev === 'ball_chase' ? null : 'ball_chase';
      if (nextId) {
        // Stays directly inside the user's CURRENT location (works in all 18 town stages!)
        setAutoShot(false);
        setIsPlaying(true);
      } else {
        setActiveShot('full');
        setCameraMode('locked25d');
        engineRef.current?.reset25DZoom();
      }
      return nextId;
    });
  }, []);

  const handleToggleBedTossShot = useCallback(() => {
    setActiveOneShot((prev) => {
      const nextId: OneShotId | null = prev === 'bed_toss' ? null : 'bed_toss';
      if (nextId) {
        const bedPlate = ROOM_PLATES.find((r) => r.id === 'bedroom_cozy') ?? DEFAULT_ROOM_PLATE;
        setAutoShot(false);
        setRoomPlateId(bedPlate.id);
        setRoomPovId('front');
        setPrimaryBgUrl(bedPlate.url);
        setUsingFallbackBg(false);
        setBgBlockedNotice(false);
        setGroundOffsetY(bedPlate.defaultGroundOffsetY);
        setHybridPropMode('hero3d');
        setManualSquish(0);
        setDoorsOpen(false);
        setCameraMode('locked25d');
        setActiveShot('full');
        setIsPlaying(true);

        // Keep the user's selected character as the flying Star (Kid #2) and ensure Parent + Kid #1 join on stage!
        setActors((curActors) => {
          const star = curActors.find((a) => a.uid === selectedActorUid) ?? curActors[0];
          if (!star) return curActors;
          const others = curActors.filter((a) => a.uid !== star.uid);
          if (others.length >= 2) return curActors;

          const nextCast: StageActorSpec[] = [star, ...others];
          const usedIds = new Set(nextCast.map((a) => a.character.id));
          if (nextCast.length < 2) {
            const parentId = usedIds.has('bambang') ? 'belang' : 'bambang';
            usedIds.add(parentId);
            nextCast.push({
              uid: nextActorUid(),
              character: getCharacterById(parentId),
              actionName: 'AN_Popo_swing_child',
              x: -1.04,
              z: 0.24,
              seatY: 0,
              rotY: 1.0,
              scaleMultiplier: 0.56,
              morphWeights: getPresetMorphWeights('smile'),
              handLeft: 'Buka',
              handRight: 'Buka',
            });
          }
          if (nextCast.length < 3) {
            const siblingId = usedIds.has('cupi') ? (usedIds.has('bobol') ? 'ido' : 'bobol') : 'cupi';
            nextCast.push({
              uid: nextActorUid(),
              character: getCharacterById(siblingId),
              actionName: 'AN_Popo_bed_glide',
              x: 0.78,
              z: -0.58,
              seatY: 0.62,
              rotY: -0.6,
              scaleMultiplier: 0.44,
              morphWeights: getPresetMorphWeights('laugh'),
              handLeft: 'Buka',
              handRight: 'Buka',
            });
          }
          return nextCast;
        });
      } else {
        setActiveShot('full');
        setCameraMode('locked25d');
        engineRef.current?.reset25DZoom();
      }
      return nextId;
    });
  }, [selectedActorUid]);

  const handleToggleRecordVideo = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;

    if (deterministicRenderRef.current?.isRunning()) {
      handleCancelRender();
      return;
    }

    if (videoRecorderRef.current?.isRecording()) {
      recordAutoStopRef.current = false;
      videoRecorderRef.current.stop();
      return;
    }

    const charId = selectedActor?.character.id ?? 'popo';

    // Prefer deterministic frame-by-frame FFmpeg MP4 render whenever FFmpeg is available
    if (ffmpegCaps?.available) {
      const useOneShot =
        renderSourceMode === 'oneshot' ||
        (renderSourceMode === 'auto' && Boolean(activeOneShot));

      if (useOneShot) {
        const shotToRender: OneShotId = activeOneShot ?? 'ball_chase';
        const shotSlug =
          shotToRender === 'ball_chase'
            ? 'dikejar-bola'
            : shotToRender === 'bed_toss'
              ? 'terbang-kasur'
              : 'tangga-sofa';
        const durationSec = getOneShotDurationSec(shotToRender);
        const filename = `halo-stage-${roomPlateId}-${charId}-${shotSlug}.mp4`;
        setAutoShot(false);
        setRenderToast(null);
        setIsRecordingVideo(true);

        const handle = startDeterministicVideoRender({
          engine,
          config: renderConfig,
          durationSec,
          filename,
          renderFrame: (frameIndex) => {
            engine.renderOfflineOneShotFrame({
              shotId: shotToRender,
              frameIndex,
              fps: renderConfig.fps,
              steppedMode: renderConfig.steppedMode,
              steppedRate: renderConfig.steppedRate,
            });
          },
          getBgImg: () => bgImgRef.current,
          getBgFit: () => bgFitRef.current,
          getColorGrade: () => colorGradeRef.current,
          getTimeOfDay: () => timeOfDayRef.current,
          getSkyReplaced: () => isSkyReplacedRef.current,
          getStageLights: () => stageLightsRef.current,
          onProgress: (p) => setRenderProgress(p),
          onComplete: (res) => {
            deterministicRenderRef.current = null;
            setIsRecordingVideo(false);
            setRenderProgress(null);
            setRenderToast(
              `Selesai: ${res.filename} (${res.frameCount} frame, ${(res.bytes / 1048576).toFixed(2)} MB)`,
            );
            window.setTimeout(() => setRenderToast(null), 6000);
          },
          onCancel: () => {
            deterministicRenderRef.current = null;
            setIsRecordingVideo(false);
            setRenderProgress(null);
          },
          onError: (msg) => {
            deterministicRenderRef.current = null;
            setIsRecordingVideo(false);
            setRenderProgress(null);
            setErrorMessage(msg);
          },
        });
        deterministicRenderRef.current = handle;
        return;
      }

      const stageDur = Math.max(
        2,
        Math.min(12, Math.round((telemetry.durationSec || renderConfig.stageDurationSec) * 10) / 10),
      );
      const filename = `halo-stage-${roomPlateId}-${charId}-panggung.mp4`;
      setAutoShot(false);
      setRenderToast(null);
      setIsRecordingVideo(true);

      const handle = startDeterministicVideoRender({
        engine,
        config: renderConfig,
        durationSec: stageDur,
        filename,
        renderFrame: (frameIndex) => {
          engine.renderOfflineStageFrame({
            frameIndex,
            fps: renderConfig.fps,
            steppedMode: renderConfig.steppedMode,
            steppedRate: renderConfig.steppedRate,
          });
        },
        getBgImg: () => bgImgRef.current,
        getBgFit: () => bgFitRef.current,
        getColorGrade: () => colorGradeRef.current,
        getTimeOfDay: () => timeOfDayRef.current,
        getSkyReplaced: () => isSkyReplacedRef.current,
        getStageLights: () => stageLightsRef.current,
        onProgress: (p) => setRenderProgress(p),
        onComplete: (res) => {
          deterministicRenderRef.current = null;
          setIsRecordingVideo(false);
          setRenderProgress(null);
          setRenderToast(
            `Selesai: ${res.filename} (${res.frameCount} frame, ${(res.bytes / 1048576).toFixed(2)} MB)`,
          );
          window.setTimeout(() => setRenderToast(null), 6000);
        },
        onCancel: () => {
          deterministicRenderRef.current = null;
          setIsRecordingVideo(false);
          setRenderProgress(null);
        },
        onError: (msg) => {
          deterministicRenderRef.current = null;
          setIsRecordingVideo(false);
          setRenderProgress(null);
          setErrorMessage(msg);
        },
      });
      deterministicRenderRef.current = handle;
      return;
    }

    // Fallback: real-time WebM MediaRecorder when FFmpeg is unavailable
    const shotToRecord: OneShotId = activeOneShot ?? 'ball_chase';
    setAutoShot(false);
    setIsPlaying(true);
    if (activeOneShot !== shotToRecord) {
      setActiveOneShot(shotToRecord);
    } else {
      engine.startOneShot(shotToRecord, 0);
    }
    recordAutoStopRef.current = true;

    const shotSlug =
      shotToRecord === 'ball_chase'
        ? 'dikejar-bola'
        : shotToRecord === 'bed_toss'
          ? 'terbang-kasur'
          : 'tangga-sofa';
    const filename = `halo-stage-${roomPlateId}-${charId}-${shotSlug}.webm`;

    // Start recording on next animation frame so Cut 1 frame 0 is freshly rendered
    requestAnimationFrame(() => {
      if (!engineRef.current) return;
      engineRef.current.startOneShot(shotToRecord, 0);
      const handle = startStageVideoRecording({
        engine: engineRef.current,
        getBgImg: () => bgImgRef.current,
        getBgFit: () => bgFitRef.current,
        getColorGrade: () => colorGradeRef.current,
        getTimeOfDay: () => timeOfDayRef.current,
        getSkyReplaced: () => isSkyReplacedRef.current,
        getStageLights: () => stageLightsRef.current,
        filename,
        fps: 30,
        onStop: () => {
          setIsRecordingVideo(false);
          videoRecorderRef.current = null;
          recordAutoStopRef.current = false;
        },
        onError: (msg) => {
          setIsRecordingVideo(false);
          videoRecorderRef.current = null;
          recordAutoStopRef.current = false;
          setErrorMessage(msg);
        },
      });
      if (handle) {
        videoRecorderRef.current = handle;
        setIsRecordingVideo(true);
      }
    });
  }, [
    activeOneShot,
    ffmpegCaps?.available,
    handleCancelRender,
    renderConfig,
    renderSourceMode,
    roomPlateId,
    selectedActor?.character.id,
    telemetry.durationSec,
  ]);

  const handleChangeCameraMode = useCallback((mode: StageCameraMode) => {
    setAutoShot(false);
    if (mode === 'full3d') {
      setActiveOneShot(null);
      setSelectedDefaultItemId(null);
      if (!isFull3DRoomSupported(roomPlateIdRef.current)) {
        const livingPlate = ROOM_PLATES.find((r) => r.id === 'living_stairs');
        if (livingPlate) {
          const frontPov = getRoomPov(livingPlate.id, 'front');
          setRoomPlateId(livingPlate.id);
          setRoomPovId('front');
          setPrimaryBgUrl(frontPov.url);
          setUsingFallbackBg(false);
          setBgBlockedNotice(false);
          setGroundOffsetY(livingPlate.defaultGroundOffsetY);
        }
      }
      // Position actors cleanly on the open woven area rug in front of the 3D sofa
      setActors((prev) =>
        prev.map((a, idx) => ({
          ...a,
          x: idx === 0 ? 0.0 : idx * 0.72,
          z: 0.28,
          seatY: 0,
          rotY: 0,
        })),
      );
    } else if (mode === 'town3d') {
      setActiveOneShot(null);
      setSelectedDefaultItemId(null);
      setSelectedPropUid(null);
      setDockCollapsed(true);
    } else if (mode === 'panorama360') {
      setActiveOneShot(null);
    } else if (
      cameraModeRef.current === 'panorama360' ||
      cameraModeRef.current === 'full3d' ||
      cameraModeRef.current === 'town3d'
    ) {
      const activePov = getRoomPov(roomPlateIdRef.current, roomPovIdRef.current);
      setPrimaryBgUrl(activePov.url);
      setUsingFallbackBg(false);
      setBgBlockedNotice(false);
    }
    setCameraMode(mode);
    if (mode === 'locked25d') {
      setActiveShot('full');
    }
  }, []);

  const handleEnterTownRoom = useCallback((targetRoomId: RoomPlateId) => {
    const plate = ROOM_PLATES.find((r) => r.id === targetRoomId);
    if (plate) {
      const frontPov = getRoomPov(plate.id, 'front');
      setRoomPlateId(plate.id);
      setRoomPovId('front');
      setPrimaryBgUrl(frontPov.url);
      setUsingFallbackBg(false);
      setBgBlockedNotice(false);
      setGroundOffsetY(plate.defaultGroundOffsetY);
    }
    setActiveOneShot(null);
    setSelectedDefaultItemId(null);
    setCameraMode('full3d');
  }, []);

  const handleApplyBgUrl = useCallback((url: string) => {
    setUsingFallbackBg(false);
    setBgBlockedNotice(false);
    setPrimaryBgUrl(url);
  }, []);

  const handleUploadBgFile = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) return;
    if (uploadedBlobUrlRef.current) {
      URL.revokeObjectURL(uploadedBlobUrlRef.current);
    }
    const blobUrl = URL.createObjectURL(file);
    uploadedBlobUrlRef.current = blobUrl;
    setUsingFallbackBg(false);
    setBgBlockedNotice(false);
    setPrimaryBgUrl(blobUrl);
  }, []);

  // Support Ctrl+V / Cmd+V pasting an image directly from clipboard onto the stage
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            e.preventDefault();
            handleUploadBgFile(file);
            return;
          }
        }
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [handleUploadBgFile]);

  const handleSelectColorGradePreset = useCallback((preset: ColorGradePresetId) => {
    setColorGrade((prev) =>
      preset === 'natural'
        ? {
            preset: 'natural',
            intensity: 0,
            warmth: 0,
            saturation: 1,
            contrast: 1,
            vignette: 0.15,
          }
        : {
            ...prev,
            preset,
            intensity: prev.intensity < 0.15 ? 0.72 : prev.intensity,
          },
    );
  }, []);

  const handlePatchColorGrade = useCallback((patch: Partial<ColorGradeSettings>) => {
    setColorGrade((prev) => ({...prev, ...patch}));
  }, []);

  const handleResetColorGrade = useCallback(() => {
    setColorGrade(DEFAULT_COLOR_GRADE_SETTINGS);
  }, []);

  const handleSelectTimeOfDay = useCallback((id: TimeOfDayId) => {
    setTimeOfDay((prev) => ({...prev, id}));
  }, []);

  const handlePatchTimeOfDay = useCallback((patch: Partial<TimeOfDaySettings>) => {
    setTimeOfDay((prev) => ({...prev, ...patch}));
  }, []);

  const handleToggleStageLightsEnabled = useCallback(() => {
    setStageLights((prev) => ({...prev, enabled: !prev.enabled}));
  }, []);

  const handleToggleStageLightHandles = useCallback(() => {
    setStageLights((prev) => ({...prev, showHandles: !prev.showHandles}));
  }, []);

  const handleSelectStageLight = useCallback((id: string) => {
    setStageLights((prev) =>
      prev.selectedLightId === id ? prev : {...prev, selectedLightId: id},
    );
  }, []);

  const handleMoveStageLight = useCallback((id: string, xNorm: number, yNorm: number) => {
    setStageLights((prev) => ({
      ...prev,
      selectedLightId: id,
      lights: moveStageLightInList(prev.lights, id, xNorm, yNorm),
    }));
  }, []);

  const handlePatchStageLight = useCallback((id: string, patch: Partial<StageLightItem>) => {
    setStageLights((prev) => ({
      ...prev,
      lights: patchStageLightInList(prev.lights, id, patch),
    }));
  }, []);

  const handleAddStageLight = useCallback(() => {
    setStageLights((prev) => {
      const nextLight = createNextStageLight(prev.lights);
      if (!nextLight) return prev;
      return {
        ...prev,
        enabled: true,
        showHandles: true,
        selectedLightId: nextLight.id,
        lights: [...prev.lights, nextLight],
      };
    });
  }, []);

  const handleRemoveStageLight = useCallback((id: string) => {
    setStageLights((prev) => {
      if (prev.lights.length <= 1) return prev;
      const remaining = prev.lights.filter((l) => l.id !== id);
      return {
        ...prev,
        lights: remaining,
        selectedLightId:
          prev.selectedLightId === id ? (remaining[0]?.id ?? null) : prev.selectedLightId,
      };
    });
  }, []);

  const handleApplyStageLightPreset = useCallback((presetId: StageLightPresetDef['id']) => {
    setStageLights((prev) => applyStageLightPreset(presetId, prev.showHandles));
  }, []);

  const handleDownloadSnapshot = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    const dataUrl = engine.captureStagePng(
      bgImgRef.current,
      bgFit,
      colorGrade,
      timeOfDay,
      isSkyReplaced,
      stageLights,
    );
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `halo-stage-${selectedActor?.character.id ?? 'scene'}-${timeOfDay.id}-${activeShot}.png`;
    link.click();
  }, [activeShot, bgFit, colorGrade, isSkyReplaced, selectedActor?.character.id, stageLights, timeOfDay]);

  const handleDownloadMultiShotSheet = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    const dataUrl = engine.captureMultiShotSheetPng(
      bgImgRef.current,
      bgFit,
      colorGrade,
      timeOfDay,
      isSkyReplaced,
      stageLights,
    );
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `halo-stage-${selectedActor?.character.id ?? 'scene'}-${timeOfDay.id}-4shot.png`;
    link.click();
  }, [bgFit, colorGrade, isSkyReplaced, selectedActor?.character.id, stageLights, timeOfDay]);

  // --- Story Director Mode (multi-beat Indonesian episodes with lip-sync, eyeline & SFX) ---
  const activeDirectorEpisode = useMemo(
    () => directorEpisodes.find((ep) => ep.id === directorEpisodeId) ?? directorEpisodes[0],
    [directorEpisodes, directorEpisodeId],
  );

  const activeDirectorFrame = useMemo(
    () =>
      directorOpen ? evaluateStoryDirectorAtTime(activeDirectorEpisode, directorTimeSec) : null,
    [directorOpen, activeDirectorEpisode, directorTimeSec],
  );

  const getStoryAudio = useCallback(() => {
    if (!storyAudioRef.current) {
      storyAudioRef.current = new StoryAudioPlayer();
    }
    return storyAudioRef.current;
  }, []);

  useEffect(() => {
    return () => {
      storyAudioRef.current?.stopSpeech();
    };
  }, []);

  useEffect(() => {
    storyAudioRef.current?.setMuted(directorMuted);
  }, [directorMuted]);

  const activateDirectorEpisode = useCallback(
    (episode: StoryEpisode) => {
      const plate = ROOM_PLATES.find((r) => r.id === episode.roomPlateId) ?? DEFAULT_ROOM_PLATE;
      const frontPov = getRoomPov(plate.id, 'front');
      setActiveOneShot(null);
      setAutoShot(false);
      setWorldMapOpen(false);
      setSelectedPropUid(null);
      setSelectedDefaultItemId(null);
      setRoomPlateId(plate.id);
      setRoomPovId('front');
      setPrimaryBgUrl(frontPov.url);
      setUsingFallbackBg(false);
      setBgBlockedNotice(false);
      setGroundOffsetY(plate.defaultGroundOffsetY);
      setCameraMode(episode.cameraMode);
      setPropInstances(createPropInstancesFromIds(episode.props));

      const firstBeat = episode.beats[0];
      const nextCast: StageActorSpec[] = episode.cast.map((member) => {
        const cue = firstBeat?.actors[member.uid];
        return {
          uid: member.uid,
          character: getCharacterById(member.characterId),
          actionName: cue?.actionName ?? 'AN_Popo_06_sway',
          x: cue?.moveFrom?.x ?? member.initialX,
          z: cue?.moveFrom?.z ?? member.initialZ,
          seatY: 0,
          rotY: cue?.moveFrom?.rotY ?? member.initialRotY,
          scaleMultiplier: member.scaleMultiplier ?? 0.56,
          morphWeights: getPresetMorphWeights(cue?.expressionId ?? 'smile'),
          handLeft: cue?.handLeft ?? 'Buka',
          handRight: cue?.handRight ?? 'Buka',
        };
      });
      setActors(nextCast);
      if (nextCast[0]) {
        setSelectedActorUid(nextCast[0].uid);
      }
      if (firstBeat?.cameraShot) {
        setActiveShot(firstBeat.cameraShot);
      }
      lastDirectorBeatKeyRef.current = '';
      storyAudioRef.current?.stopSpeech();
      setDirectorEpisodeId(episode.id);
      setDirectorTimeSec(0);
      setDirectorPlaying(true);
    },
    [],
  );

  const handleToggleDirectorMode = useCallback(() => {
    if (directorOpen) {
      storyAudioRef.current?.stopSpeech();
      engineRef.current?.setDirectorFrame(null, false, false);
      setDirectorPlaying(false);
      setDirectorOpen(false);
      return;
    }
    setDirectorOpen(true);
    setDirectorEditorExpanded(false);
    activateDirectorEpisode(activeDirectorEpisode);
  }, [activeDirectorEpisode, activateDirectorEpisode, directorOpen]);

  const handleSelectDirectorEpisode = useCallback(
    (episodeId: string) => {
      const target = directorEpisodes.find((e) => e.id === episodeId);
      if (!target) return;
      activateDirectorEpisode(target);
    },
    [activateDirectorEpisode, directorEpisodes],
  );

  const handleResetDirectorEpisode = useCallback(() => {
    const original = STORY_EPISODES.find((e) => e.id === activeDirectorEpisode.id);
    if (!original) return;
    const freshCopy: StoryEpisode = {
      ...original,
      cast: original.cast.map((m) => ({...m})),
      beats: original.beats.map((b) => ({...b, actors: {...b.actors}})),
    };
    setDirectorEpisodes((prev) => prev.map((ep) => (ep.id === freshCopy.id ? freshCopy : ep)));
    activateDirectorEpisode(freshCopy);
  }, [activateDirectorEpisode, activeDirectorEpisode.id]);

  const handleUpdateDirectorBeat = useCallback(
    (beatId: string, patch: Partial<Omit<StoryBeat, 'id' | 'startSec' | 'endSec'>>) => {
      setDirectorEpisodes((prev) =>
        prev.map((ep) =>
          ep.id === activeDirectorEpisode.id ? updateBeatInEpisode(ep, beatId, patch) : ep,
        ),
      );
    },
    [activeDirectorEpisode.id],
  );

  const handleAddDirectorBeat = useCallback(() => {
    setDirectorEpisodes((prev) =>
      prev.map((ep) => (ep.id === activeDirectorEpisode.id ? addBeatToEpisode(ep) : ep)),
    );
  }, [activeDirectorEpisode.id]);

  const handleDeleteDirectorBeat = useCallback(
    (beatId: string) => {
      setDirectorEpisodes((prev) =>
        prev.map((ep) =>
          ep.id === activeDirectorEpisode.id ? deleteBeatFromEpisode(ep, beatId) : ep,
        ),
      );
    },
    [activeDirectorEpisode.id],
  );

  const handleRecordDirectorEpisode = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    if (deterministicRenderRef.current?.isRunning()) {
      handleCancelRender();
      return;
    }
    if (videoRecorderRef.current?.isRecording()) {
      directorRecordStopRef.current = false;
      videoRecorderRef.current.stop();
      return;
    }

    if (ffmpegCaps?.available) {
      storyAudioRef.current?.stopSpeech();
      setDirectorPlaying(false);
      setRenderToast(null);
      setIsRecordingVideo(true);
      const ep = activeDirectorEpisode;
      const filename = `halo-stage-episode-${ep.id}.mp4`;

      const handle = startDeterministicVideoRender({
        engine,
        config: renderConfig,
        durationSec: ep.durationSec,
        filename,
        renderFrame: (frameIndex) => {
          const {actorTimeSec, cameraTimeSec} = computeDeterministicFrameTimes({
            frameIndex,
            fps: renderConfig.fps,
            steppedMode: renderConfig.steppedMode,
            steppedRate: renderConfig.steppedRate,
          });
          const smoothFrame = evaluateStoryDirectorAtTime(ep, cameraTimeSec);
          const actorFrame = evaluateStoryDirectorAtTime(ep, actorTimeSec);
          engine.renderOfflineDirectorFrame({
            smoothFrame,
            actorFrame,
            frameIndex,
            fps: renderConfig.fps,
            steppedMode: renderConfig.steppedMode,
            steppedRate: renderConfig.steppedRate,
          });
        },
        getBgImg: () => bgImgRef.current,
        getBgFit: () => bgFitRef.current,
        getColorGrade: () => colorGradeRef.current,
        getTimeOfDay: () => timeOfDayRef.current,
        getSkyReplaced: () => isSkyReplacedRef.current,
        getStageLights: () => stageLightsRef.current,
        paintOverlay: renderConfig.burnSubtitles
          ? (ctx, w, h, frameIndex) => {
              const {cameraTimeSec} = computeDeterministicFrameTimes({
                frameIndex,
                fps: renderConfig.fps,
                steppedMode: renderConfig.steppedMode,
                steppedRate: renderConfig.steppedRate,
              });
              const frame = evaluateStoryDirectorAtTime(ep, cameraTimeSec);
              paintDirectorSubtitleOnCanvas(ctx, w, h, frame, ep);
            }
          : undefined,
        onProgress: (p) => setRenderProgress(p),
        onComplete: (res) => {
          deterministicRenderRef.current = null;
          setIsRecordingVideo(false);
          setRenderProgress(null);
          setRenderToast(
            `Selesai: ${res.filename} (${res.frameCount} frame, ${(res.bytes / 1048576).toFixed(2)} MB)`,
          );
          window.setTimeout(() => setRenderToast(null), 6000);
        },
        onCancel: () => {
          deterministicRenderRef.current = null;
          setIsRecordingVideo(false);
          setRenderProgress(null);
        },
        onError: (msg) => {
          deterministicRenderRef.current = null;
          setIsRecordingVideo(false);
          setRenderProgress(null);
          setErrorMessage(msg);
        },
      });
      deterministicRenderRef.current = handle;
      return;
    }

    lastDirectorBeatKeyRef.current = '';
    setDirectorTimeSec(0);
    setDirectorPlaying(true);
    directorRecordStopRef.current = true;
    const filename = `halo-stage-episode-${activeDirectorEpisode.id}.webm`;

    requestAnimationFrame(() => {
      if (!engineRef.current) return;
      const handle = startStageVideoRecording({
        engine: engineRef.current,
        getBgImg: () => bgImgRef.current,
        getBgFit: () => bgFitRef.current,
        getColorGrade: () => colorGradeRef.current,
        getTimeOfDay: () => timeOfDayRef.current,
        getSkyReplaced: () => isSkyReplacedRef.current,
        getStageLights: () => stageLightsRef.current,
        filename,
        fps: 30,
        onStop: () => {
          setIsRecordingVideo(false);
          videoRecorderRef.current = null;
          directorRecordStopRef.current = false;
        },
        onError: (msg) => {
          setIsRecordingVideo(false);
          videoRecorderRef.current = null;
          directorRecordStopRef.current = false;
          setErrorMessage(msg);
        },
      });
      if (handle) {
        videoRecorderRef.current = handle;
        setIsRecordingVideo(true);
      }
    });
  }, [activeDirectorEpisode, ffmpegCaps?.available, handleCancelRender, renderConfig]);

  // Advance Story Director playhead smoothly while playing
  useEffect(() => {
    if (!directorOpen || !directorPlaying) return;
    let rafId = 0;
    let lastMs = performance.now();
    const totalDur = Math.max(0.5, activeDirectorEpisode.durationSec);

    const step = (nowMs: number) => {
      const dt = Math.min((nowMs - lastMs) / 1000, 0.12);
      lastMs = nowMs;
      setDirectorTimeSec((prev) => {
        const next = prev + dt * playbackSpeed;
        if (next >= totalDur) {
          if (directorRecordStopRef.current && videoRecorderRef.current?.isRecording()) {
            directorRecordStopRef.current = false;
            videoRecorderRef.current.stop();
            setDirectorPlaying(false);
            return totalDur;
          }
          lastDirectorBeatKeyRef.current = '';
          return next % totalDur;
        }
        return next;
      });
      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [activeDirectorEpisode.durationSec, directorOpen, directorPlaying, playbackSpeed]);

  // Push evaluated Director Frame into HaloStageEngine + trigger camera cuts & voice/SFX on beat entry
  useEffect(() => {
    const engine = engineRef.current;
    if (!directorOpen || !activeDirectorFrame) {
      engine?.setDirectorFrame(null, false, false);
      return;
    }

    engine?.setDirectorFrame(activeDirectorFrame, directorPlaying, false);

    if (activeDirectorFrame.cameraShot !== activeShot) {
      setActiveShot(activeDirectorFrame.cameraShot);
    }

    if (directorPlaying) {
      const beat = activeDirectorFrame.beat;
      const beatKey = `${activeDirectorFrame.episodeId}:${beat.id}`;
      if (lastDirectorBeatKeyRef.current !== beatKey) {
        lastDirectorBeatKeyRef.current = beatKey;
        const audio = getStoryAudio();
        if (beat.sfx && beat.sfx !== 'none') {
          audio.playSfx(beat.sfx);
        }
        if (beat.dialogue.trim().length > 0) {
          const speaker = beat.speakerUid
            ? activeDirectorEpisode.cast.find((c) => c.uid === beat.speakerUid) ?? null
            : null;
          audio.speakDialogue(beat.dialogue, speaker);
        }
      }
    }
  }, [
    activeDirectorEpisode.cast,
    activeDirectorFrame,
    activeShot,
    directorOpen,
    directorPlaying,
    getStoryAudio,
  ]);

  // Exit Director Mode cleanly if user switches to open-world 3D Town
  useEffect(() => {
    if (cameraMode === 'town3d' && directorOpen) {
      storyAudioRef.current?.stopSpeech();
      engineRef.current?.setDirectorFrame(null, false, false);
      setDirectorPlaying(false);
      setDirectorOpen(false);
    }
  }, [cameraMode, directorOpen]);

  // Headless CLI deterministic render bridge (used by scripts/renderStageVideo.mjs)
  useEffect(() => {
    type CaptureSession = {
      width: number;
      height: number;
      fps: number;
      steppedMode: SteppedMotionMode;
      steppedRate: number;
      mode: 'stage' | 'oneshot' | 'director';
      shotId: OneShotId;
      episode: StoryEpisode | null;
      durationSec: number;
      burnSubtitles: boolean;
      canvas: HTMLCanvasElement;
      ctx: CanvasRenderingContext2D;
    };
    let activeSession: CaptureSession | null = null;

    const api = {
      isReady: () =>
        Boolean(engineRef.current) && !loadingState.loading && telemetry.loadedActorCount > 0,
      getState: () => ({
        roomPlateId,
        cameraMode,
        loadedActorCount: telemetry.loadedActorCount,
        activeOneShot,
        directorOpen,
        episodes: directorEpisodes.map((ep) => ({
          id: ep.id,
          title: ep.title,
          durationSec: ep.durationSec,
        })),
      }),
      configure: async (opts: {
        roomPlateId?: RoomPlateId;
        cameraMode?: StageCameraMode;
        episodeId?: string;
        oneShotId?: OneShotId | null;
      }) => {
        if (opts.episodeId) {
          const target = directorEpisodes.find((e) => e.id === opts.episodeId);
          if (!target) throw new Error(`Episode tidak ditemukan: ${opts.episodeId}`);
          setDirectorOpen(true);
          activateDirectorEpisode(target);
        } else {
          if (opts.roomPlateId && opts.roomPlateId !== roomPlateId) {
            handleSelectRoomPlate(opts.roomPlateId, 'front');
          }
          if (opts.cameraMode && opts.cameraMode !== cameraMode) {
            handleChangeCameraMode(opts.cameraMode);
          }
          if (opts.oneShotId !== undefined) {
            setActiveOneShot(opts.oneShotId);
          }
        }
        await new Promise((r) => window.setTimeout(r, 350));
      },
      beginCapture: (opts: {
        width: number;
        height: number;
        fps: number;
        steppedMode: SteppedMotionMode;
        steppedRate?: number;
        mode: 'stage' | 'oneshot' | 'director';
        shotId?: OneShotId;
        episodeId?: string;
        durationSec?: number;
        burnSubtitles?: boolean;
      }) => {
        const engine = engineRef.current;
        if (!engine) throw new Error('Engine belum siap.');
        const safeW = Math.max(320, Math.round(opts.width / 2) * 2);
        const safeH = Math.max(180, Math.round(opts.height / 2) * 2);
        const canvas = document.createElement('canvas');
        canvas.width = safeW;
        canvas.height = safeH;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Gagal membuat kanvas capture.');
        const episode =
          opts.mode === 'director'
            ? directorEpisodes.find((e) => e.id === opts.episodeId) ?? activeDirectorEpisode
            : null;
        const shotId: OneShotId = opts.shotId ?? 'ball_chase';
        const durationSec =
          opts.durationSec ??
          (opts.mode === 'director' && episode
            ? episode.durationSec
            : opts.mode === 'oneshot'
              ? getOneShotDurationSec(shotId)
              : 4);
        const fps = Math.max(1, Math.min(60, Math.round(opts.fps || 24)));
        const steppedRate = opts.steppedRate && opts.steppedRate > 0 ? opts.steppedRate : 12;

        storyAudioRef.current?.stopSpeech();
        setDirectorPlaying(false);
        setIsPlaying(false);

        engine.beginOfflineCapture(safeW, safeH, {
          steppedMode: opts.steppedMode,
          steppedRate,
        });

        activeSession = {
          width: safeW,
          height: safeH,
          fps,
          steppedMode: opts.steppedMode,
          steppedRate,
          mode: opts.mode,
          shotId,
          episode,
          durationSec,
          burnSubtitles: opts.burnSubtitles !== false,
          canvas,
          ctx,
        };
        return {
          width: safeW,
          height: safeH,
          fps,
          durationSec,
          totalFrames: Math.max(1, Math.round(durationSec * fps)),
        };
      },
      captureFrameDataUrl: (frameIndex: number, mimeType = 'image/jpeg', quality = 0.94) => {
        const engine = engineRef.current;
        if (!engine || !activeSession) throw new Error('Sesi capture belum dimulai.');
        const s = activeSession;
        if (s.mode === 'oneshot') {
          engine.renderOfflineOneShotFrame({
            shotId: s.shotId,
            frameIndex,
            fps: s.fps,
            steppedMode: s.steppedMode,
            steppedRate: s.steppedRate,
          });
        } else if (s.mode === 'director' && s.episode) {
          const {actorTimeSec, cameraTimeSec} = computeDeterministicFrameTimes({
            frameIndex,
            fps: s.fps,
            steppedMode: s.steppedMode,
            steppedRate: s.steppedRate,
          });
          const smoothFrame = evaluateStoryDirectorAtTime(s.episode, cameraTimeSec);
          const actorFrame = evaluateStoryDirectorAtTime(s.episode, actorTimeSec);
          engine.renderOfflineDirectorFrame({
            smoothFrame,
            actorFrame,
            frameIndex,
            fps: s.fps,
            steppedMode: s.steppedMode,
            steppedRate: s.steppedRate,
          });
        } else {
          engine.renderOfflineStageFrame({
            frameIndex,
            fps: s.fps,
            steppedMode: s.steppedMode,
            steppedRate: s.steppedRate,
          });
        }
        engine.compositeCurrentFrameToCanvas(
          s.ctx,
          s.width,
          s.height,
          bgImgRef.current,
          bgFitRef.current,
          colorGradeRef.current,
          timeOfDayRef.current,
          isSkyReplacedRef.current,
          stageLightsRef.current,
        );
        if (s.mode === 'director' && s.episode && s.burnSubtitles) {
          const {cameraTimeSec} = computeDeterministicFrameTimes({
            frameIndex,
            fps: s.fps,
            steppedMode: s.steppedMode,
            steppedRate: s.steppedRate,
          });
          const frame = evaluateStoryDirectorAtTime(s.episode, cameraTimeSec);
          paintDirectorSubtitleOnCanvas(s.ctx, s.width, s.height, frame, s.episode);
        }
        const dataUrl = s.canvas.toDataURL(
          mimeType,
          mimeType === 'image/jpeg' ? quality : undefined,
        );
        const comma = dataUrl.indexOf(',');
        return comma >= 0 ? dataUrl.slice(comma + 1) : dataUrl;
      },
      endCapture: () => {
        activeSession = null;
        engineRef.current?.endOfflineCapture();
      },
    };

    (window as unknown as {__WORLD_STAGE_RENDER__?: typeof api}).__WORLD_STAGE_RENDER__ = api;
    return () => {
      if (activeSession) {
        activeSession = null;
        engineRef.current?.endOfflineCapture();
      }
      delete (window as unknown as {__WORLD_STAGE_RENDER__?: typeof api}).__WORLD_STAGE_RENDER__;
    };
  }, [
    activateDirectorEpisode,
    activeDirectorEpisode,
    activeOneShot,
    cameraMode,
    directorEpisodes,
    directorOpen,
    handleChangeCameraMode,
    handleSelectRoomPlate,
    loadingState.loading,
    roomPlateId,
    telemetry.loadedActorCount,
  ]);

  return (
    <main
      className="relative h-dvh w-screen overflow-hidden bg-[#181411] select-none"
      data-actor-count={actors.length}
      data-director-open={directorOpen ? 'on' : 'off'}
      data-director-episode={directorOpen ? activeDirectorEpisode.id : ''}
      data-active-character={selectedActor?.character.id ?? ''}
      data-loaded-actors={telemetry.loadedActorCount}
      data-room-plate={roomPlateId}
      data-room-pov={roomPovId}
      data-hybrid-mode={effectiveHybridPropMode}
      data-pov-prop-count={activePovPropMeta.accessoryLabels.length}
      data-color-grade={colorGrade.preset}
      data-time-of-day={timeOfDay.id}
      data-sky-replaced={isSkyReplaced ? 'yes' : 'no'}
      data-room-outdoor={isCurrentRoomOutdoor ? 'yes' : 'no'}
      data-stage-lights-enabled={stageLights.enabled ? 'on' : 'off'}
      data-stage-lights-count={stageLights.lights.length}
      data-stage-light-handles={stageLights.showHandles ? 'visible' : 'hidden'}
      data-camera-mode={cameraMode}
      data-active-shot={activeShot}
      data-auto-shot={autoShot ? 'on' : 'off'}
      data-oneshot-active={activeOneShot ? 'on' : 'off'}
      data-oneshot-id={activeOneShot ?? ''}
      data-oneshot-phase={telemetry.oneShotPhaseId ?? ''}
      data-recording-video={isRecordingVideo ? 'on' : 'off'}
      data-zoom-level={zoomLevel.toFixed(2)}
      data-selected-actor-scale={
        selectedActor
          ? computeEffectiveActorScale(
              selectedActor.character.canonicalScale,
              selectedActor.scaleMultiplier,
            ).toFixed(2)
          : '0.70'
      }
      onDragOver={(e) => {
        if (e.dataTransfer?.types?.includes('Files')) {
          e.preventDefault();
          setIsDragOverBg(true);
        }
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) {
          setIsDragOverBg(false);
        }
      }}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragOverBg(false);
        const file = e.dataTransfer?.files?.[0];
        if (file && file.type.startsWith('image/')) {
          handleUploadBgFile(file);
        }
      }}
    >
      <input
        ref={quickBgFileRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleUploadBgFile(file);
          e.target.value = '';
        }}
      />

      {/* Unified 2D + 3D Stage Composite Wrapper (Applies master Color Grading uniformly across background plate, 3D props & characters) */}
      <div
        data-testid="stage-grade-composite"
        style={
          stageGradeEffect.isActive && stageGradeEffect.cssFilter !== 'none'
            ? {filter: stageGradeEffect.cssFilter}
            : undefined
        }
        className="absolute inset-0 overflow-hidden"
      >
        {/* Time-of-Day Relight Wrapper: when real sky replacement is active, 2D plate is already transformed so filter applies strictly to 3D layer in Locked 2.5D */}
        <div
          data-testid="stage-time-relight"
          style={
            !isSkyReplaced && timeOfDayEffect.relightCssFilter !== 'none'
              ? {filter: timeOfDayEffect.relightCssFilter}
              : undefined
          }
          className="absolute inset-0 transition-[filter] duration-300"
        >
          {/* Layer 0: Full-bleed Painted 2D Background Plate (real sky/window replaced for Siang / Sore / Malam) */}
          <div
            ref={bgStageRef}
            style={{transformOrigin: '0 0', willChange: 'transform'}}
            className={`absolute inset-0 pointer-events-none ${
              cameraMode !== 'locked25d' ? 'opacity-0' : 'opacity-100'
            }`}
          >
            <img
              ref={bgImgRef}
              src={displayBgSrc}
              alt="Latar belakang panggung Halo Stage"
              referrerPolicy="no-referrer"
              onLoad={syncBgImageLayout}
              onError={() => {
                if (!usingFallbackBg) {
                  setUsingFallbackBg(true);
                  if (primaryBgUrl.includes('googleusercontent.com')) {
                    setBgBlockedNotice(true);
                  }
                }
              }}
              style={
                bgFit === 'cover'
                  ? {
                      position: 'absolute',
                      left: '50%',
                      top: '50%',
                      transform: 'translate(-50%, -50%)',
                      maxWidth: 'none',
                      maxHeight: 'none',
                    }
                  : undefined
              }
              className={
                bgFit === 'cover'
                  ? 'pointer-events-none select-none'
                  : 'absolute inset-0 w-full h-full object-contain bg-[#181411] pointer-events-none select-none'
              }
            />
          </div>

          {/* Layer 1: Dedicated Isolated WebGL Canvas Host (Characters + Hybrid 2.5D Hero Props) */}
          <div
            ref={canvasHostRef}
            data-testid="stage-canvas-host"
            style={
              isSkyReplaced &&
              cameraMode === 'locked25d' &&
              timeOfDayEffect.relightCssFilter !== 'none'
                ? {filter: timeOfDayEffect.relightCssFilter}
                : undefined
            }
            className={`absolute inset-0 w-full h-full touch-none ${
              cameraMode !== 'locked25d' || Math.abs(zoomLevel - 1) > 0.02
                ? 'cursor-grab active:cursor-grabbing'
                : 'cursor-default'
            }`}
          />
        </div>

        {/* Layer 1.3 & 1.4: Time-of-Day Atmosphere (sunbeams, cozy indoor lamps, outdoor fireflies; skipped in town3d which has true 3D sky & clouds) */}
        {cameraMode !== 'town3d' && (
          <TimeOfDayOverlay effect={timeOfDayEffect} skyReplaced={isSkyReplaced} />
        )}

        {/* Layer 1.5: Unified Color Grading Atmospheric Wash, Sun Harmony & Soft Vignette */}
        {stageGradeEffect.isActive && (
          <>
            {stageGradeEffect.washOpacity > 0.002 && (
              <div
                aria-hidden="true"
                data-testid="stage-grade-wash"
                style={{
                  backgroundColor: stageGradeEffect.washColor,
                  mixBlendMode: stageGradeEffect.washBlendMode,
                  opacity: stageGradeEffect.washOpacity,
                }}
                className="absolute inset-0 pointer-events-none"
              />
            )}
            {stageGradeEffect.sunGlowOpacity > 0.002 &&
              (timeOfDayEffect.id !== 'night' ||
                stageGradeEffect.presetDef.id === 'twilight_cinema') && (
              <div
                aria-hidden="true"
                style={{
                  backgroundImage: stageGradeEffect.sunGlowGradient,
                  mixBlendMode: 'soft-light',
                  opacity: stageGradeEffect.sunGlowOpacity,
                }}
                className="absolute inset-0 pointer-events-none"
              />
            )}
            {stageGradeEffect.vignetteOpacity > 0.002 && (
              <div
                aria-hidden="true"
                style={{
                  backgroundImage: stageGradeEffect.vignetteGradient,
                  mixBlendMode: 'multiply',
                  opacity: stageGradeEffect.vignetteOpacity,
                }}
                className="absolute inset-0 pointer-events-none"
              />
            )}
          </>
        )}

        {/* Layer 1.6: Interactive Draggable Stage Lights (2D Glow + Draggable Lamp Handles) */}
        {cameraMode !== 'town3d' && (
          <StageLightsOverlay
            settings={stageLights}
            hideHandles={isRecordingVideo || worldMapOpen || directorOpen}
            onSelectLight={handleSelectStageLight}
            onMoveLight={handleMoveStageLight}
          />
        )}
      </div>

      {/* Drag-and-Drop Background Overlay */}
      {isDragOverBg && (
        <div className="fixed inset-4 z-40 rounded-2xl border-2 border-dashed border-[#E87A3E] bg-[#181411]/[0.78] flex items-center justify-center pointer-events-none">
          <div className="text-center space-y-1">
            <div className="text-base font-semibold text-[#FAF6F0]">
              Lepaskan gambar untuk menjadikannya latar panggung
            </div>
            <div className="text-xs text-[#C8BEB3]">PNG, JPG, atau WebP</div>
          </div>
        </div>
      )}

      {/* Layer 2: Minimal Responsive Top Bar (Wordmark + Horizontally Scrollable Controls on Mobile) */}
      <aside className="studio-sidebar" aria-label="Kontrol studio">
        <button type="button" className="studio-sidebar-toggle" aria-expanded={studioPanelOpen}
          aria-controls="studio-sidebar-body" onClick={() => setStudioPanelOpen((open) => !open)}>
          <span>Kontrol Studio</span><span aria-hidden="true">{studioPanelOpen ? '›' : '‹'}</span>
        </button>
        <div id="studio-sidebar-body" className="studio-sidebar-body" hidden={!studioPanelOpen}>
        <header className="studio-quick">
        <div className="pointer-events-auto inline-flex items-center gap-1.5 px-2 py-1.5 rounded-lg bg-[#181411]/[0.90] border border-[#FAF6F0]/12 shrink-0 sm:shrink sm:min-w-0 sm:max-w-[145px] xl:max-w-[170px] 2xl:max-w-none overflow-hidden">
          <h1 className="text-[11px] sm:text-sm font-bold tracking-tight text-[#FAF6F0] whitespace-nowrap shrink-0">
            Halo Stage
          </h1>
          {selectedActor && (
            <>
              <span className="text-[#FAF6F0]/25 hidden sm:inline shrink-0" aria-hidden="true">
                ·
              </span>
              <span className="hidden sm:inline text-xs text-[#E5DBD0] whitespace-nowrap shrink-0">
                {selectedActor.character.name}
                <span className="hidden 2xl:inline font-mono-tabular text-[#B8ADA0] ml-1">
                  {computeEffectiveActorScale(
                    selectedActor.character.canonicalScale,
                    selectedActor.scaleMultiplier,
                  ).toFixed(2)}
                  ×
                </span>
              </span>
            </>
          )}
          <span className="text-[#FAF6F0]/25 hidden 2xl:inline shrink-0" aria-hidden="true">
            ·
          </span>
          <span className="text-xs text-[#B8ADA0] hidden 2xl:inline whitespace-nowrap truncate">
            {activeRoomPlate.label}
            <span className="font-mono-tabular text-[#8C8177] ml-1.5">
              {roomOrderPos.index}/{roomOrderPos.total}
            </span>
          </span>
          <span className="text-[#FAF6F0]/25 hidden 2xl:inline shrink-0" aria-hidden="true">
            ·
          </span>
          <span className="text-xs text-[#F5D2A8] hidden 2xl:inline whitespace-nowrap shrink-0">
            {activeRoomPov.shortLabel}
          </span>
          <span className="text-[#FAF6F0]/25 hidden 2xl:inline shrink-0" aria-hidden="true">
            ·
          </span>
          <span className="text-xs text-[#E87A3E] hidden 2xl:inline whitespace-nowrap shrink-0 font-medium">
            {activeOneShot === 'ball_chase'
              ? 'Shot · Dikejar Bola (6 Cut)'
              : activeOneShot === 'bed_toss'
                ? 'Shot · Terbang ke Kasur (5 Cut)'
                : activeOneShot === 'stairs_to_sofa'
                  ? '1-Shot · Tangga → Sofa'
                  : activeShotDef.label}
          </span>
        </div>

        <details className="studio-details studio-quick-details">
          <summary>Kontrol cepat</summary>
        <div
          data-testid="topbar-controls-scroll"
          aria-label="Kontrol cepat panggung"
          onWheel={(e) => {
            const el = e.currentTarget;
            if (el.scrollWidth > el.clientWidth && Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
              el.scrollLeft += e.deltaY;
            }
          }}
          className="pointer-events-auto flex-1 min-w-0 flex items-center overflow-x-auto overscroll-x-contain touch-pan-x studio-scroll-x py-0.5"
        >
          <div className="flex items-center gap-1 shrink-0 ml-auto pr-0.5">
          {/* Mobile 1-tap Shot Strip Toggle */}
          <button
            type="button"
            onClick={() => setMobileShotsOpen((o) => !o)}
            aria-expanded={mobileShotsOpen}
            aria-label={`Pilih shot kamera (${activeShotDef.shortLabel})`}
            className={`md:hidden inline-flex items-center gap-1 px-2 py-1.5 sm:py-2 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              mobileShotsOpen || autoShot
                ? 'bg-[#E87A3E] text-[#181411] border-[#E87A3E] font-semibold'
                : 'bg-[#181411]/[0.90] text-[#FAF6F0] border-[#FAF6F0]/14'
            }`}
          >
            <Camera className="w-3.5 h-3.5 shrink-0" />
            <span className="sm:hidden">Shot</span>
            <span className="hidden sm:inline">{activeShotDef.shortLabel}</span>
          </button>

          {!activeOneShot && cameraMode === 'locked25d' && Math.abs(zoomLevel - 1) > 0.03 && (
            <button
              type="button"
              onClick={() => {
                setAutoShot(false);
                setActiveShot('full');
                engineRef.current?.reset25DZoom();
              }}
              aria-label="Reset zoom ke 1x"
              className="inline-flex items-center gap-1 px-2 sm:px-2.5 py-2 rounded-lg bg-[#181411]/[0.90] hover:bg-[#26201C] border border-[#E87A3E]/55 text-xs font-medium text-[#FAF6F0] transition-colors whitespace-nowrap"
            >
              <span className="font-mono-tabular text-[#E87A3E]">{zoomLevel.toFixed(1)}×</span>
              <RotateCcw className="w-3.5 h-3.5 text-[#E87A3E] sm:hidden" />
              <span className="hidden sm:inline">Reset Zoom</span>
            </button>
          )}

          {/* 1-Tap Time-of-Day Scenario Switcher: Pagi / Siang / Sore / Malam */}
          <div
            role="group"
            aria-label="Skenario waktu panggung"
            className="hidden md:inline-flex items-center gap-0.5 p-0.5 rounded-lg bg-[#181411]/[0.90] border border-[#FAF6F0]/14"
          >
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
                  data-testid={`topbar-tod-${sc.id}`}
                  aria-pressed={active}
                  aria-label={`Waktu ${sc.label}`}
                  title={`${sc.label} (${sc.clockLabel}) — ${sc.description} (Tekan T untuk ganti)`}
                  onClick={() => handleSelectTimeOfDay(sc.id)}
                  className={`inline-flex items-center gap-1 px-1.5 py-1.5 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#E87A3E] ${
                    active
                      ? sc.id === 'night'
                        ? 'bg-[#3C4F94] text-[#FFF6D6] font-semibold'
                        : sc.id === 'afternoon'
                          ? 'bg-[#E87A3E] text-[#181411] font-semibold'
                          : sc.id === 'noon'
                            ? 'bg-[#8FD0FA] text-[#14202B] font-semibold'
                            : 'bg-[#F5C56B] text-[#181411] font-semibold'
                      : 'text-[#B8ADA0] hover:text-[#FAF6F0] hover:bg-[#26201C]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span className="hidden xl:inline">{sc.shortLabel}</span>
                </button>
              );
            })}
          </div>

          {/* Compact Mobile 1-Tap Time-of-Day Cycle Button */}
          <button
            type="button"
            data-testid="mobile-tod-cycle"
            onClick={() => handleSelectTimeOfDay(getNextTimeOfDayId(timeOfDay.id))}
            aria-label={`Ganti waktu (aktif: ${timeOfDayEffect.def.label})`}
            title={`Waktu aktif: ${timeOfDayEffect.def.label} — ketuk untuk ganti Pagi/Siang/Sore/Malam`}
            className="md:hidden inline-flex items-center gap-1 px-2 py-1.5 sm:py-2 rounded-lg bg-[#181411]/[0.90] border border-[#FAF6F0]/14 text-xs font-medium text-[#FAF6F0] whitespace-nowrap shrink-0"
          >
            {timeOfDay.id === 'morning' ? (
              <Sunrise className="w-3.5 h-3.5 text-[#F5C56B] shrink-0" />
            ) : timeOfDay.id === 'noon' ? (
              <Sun className="w-3.5 h-3.5 text-[#8FD0FA] shrink-0" />
            ) : timeOfDay.id === 'afternoon' ? (
              <Sunset className="w-3.5 h-3.5 text-[#E87A3E] shrink-0" />
            ) : (
              <Moon className="w-3.5 h-3.5 text-[#C5D4FF] shrink-0" />
            )}
            <span>{timeOfDayEffect.def.shortLabel}</span>
          </button>

          {/* Always-accessible 1-Tap Color Grading Shortcut */}
          <button
            type="button"
            data-testid="btn-open-color-grade"
            onClick={() => {
              setActiveTab('panggung');
              setDockCollapsed(false);
              window.setTimeout(() => {
                document
                  .querySelector('[data-testid="color-grading-panel"]')
                  ?.scrollIntoView({behavior: 'smooth', block: 'nearest'});
              }, 80);
            }}
            aria-label={`Color Grading aktif: ${colorGradeEffect.presetDef.label}`}
            title={`Buka Color Grading (${colorGradeEffect.presetDef.label}) — menyatukan warna latar 2D, properti & karakter`}
            className={`inline-flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 sm:py-2 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#E87A3E] ${
              colorGradeEffect.isActive
                ? 'bg-[#181411]/[0.90] hover:bg-[#26201C] text-[#FAF6F0] border-[#E8A87C]/55'
                : 'bg-[#181411]/[0.90] hover:bg-[#26201C] text-[#B8ADA0] border-[#FAF6F0]/14'
            }`}
          >
            <span
              className="w-2.5 h-2.5 rounded-sm border border-[#181411]/40 shrink-0"
              style={{backgroundColor: colorGradeEffect.presetDef.swatchHex}}
              aria-hidden="true"
            />
            <Palette className="w-3.5 h-3.5 text-[#F5D2A8] hidden sm:inline shrink-0" />
            <span className="hidden 2xl:inline">{colorGradeEffect.presetDef.shortLabel}</span>
            <span className="2xl:hidden">Grade</span>
          </button>

          {/* 1-Tap Draggable Stage Lights Quick Popover Toggle */}
          <button
            type="button"
            data-testid="btn-toggle-lights-popover"
            aria-expanded={lightsPopoverOpen}
            aria-label={`Atur Lampu Panggung (${stageLights.enabled ? `${stageLights.lights.length} aktif` : 'mati'})`}
            title="Atur Lampu Panggung — geser ikon lampu langsung di layar untuk mengatur pencahayaan"
            onClick={() => setLightsPopoverOpen((o) => !o)}
            className={`inline-flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 sm:py-2 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#FFD084] ${
              lightsPopoverOpen
                ? 'bg-[#FFD084] text-[#181411] border-[#FFD084] font-semibold'
                : stageLights.enabled
                  ? 'bg-[#181411]/[0.90] hover:bg-[#26201C] text-[#FAF6F0] border-[#FFD084]/55'
                  : 'bg-[#181411]/[0.90] hover:bg-[#26201C] text-[#B8ADA0] border-[#FAF6F0]/14'
            }`}
          >
            <Lightbulb
              className={`w-3.5 h-3.5 shrink-0 ${
                lightsPopoverOpen
                  ? 'text-[#181411]'
                  : stageLights.enabled
                    ? 'text-[#FFD084]'
                    : 'text-[#8E8379]'
              }`}
            />
            <span>Lampu</span>
            {stageLights.enabled && (
              <span
                className={`font-mono-tabular text-[11px] ${
                  lightsPopoverOpen ? 'text-[#181411]/80' : 'text-[#FFD084]'
                }`}
              >
                {stageLights.lights.length}
              </span>
            )}
          </button>

          {/* Always-visible 1-Tap Bluey Yoga Ball Chase Shot (works in any of the 18 locations) */}
          <button
            type="button"
            onClick={handleToggleBallChaseShot}
            aria-pressed={activeOneShot === 'ball_chase'}
            aria-label="Putar Shot Dikejar Bola di lokasi ini"
            title="Putar shot video Dikejar Bola (6 cut otomatis) di lokasi saat ini"
            className={`inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-1.5 sm:py-2 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#76E3A1] ${
              activeOneShot === 'ball_chase'
                ? 'bg-[#76E3A1] hover:bg-[#8BEDB2] text-[#181411] border-[#76E3A1]'
                : 'bg-[#17281F]/[0.94] hover:bg-[#20382B] text-[#9BF0BD] border-[#76E3A1]/55'
            }`}
          >
            <Clapperboard className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline">Dikejar Bola</span>
            <span className="sm:hidden">Bola</span>
          </button>

          {/* Always-accessible Interactive 2.5D Town World Map Switcher */}
          <button
            type="button"
            onClick={() => setWorldMapOpen(true)}
            aria-label="Buka Peta Kota Halo 2.5D"
            title="Buka Peta Dunia Kota Halo (Rumah, Sekolah, Rumah Sakit, Jalan Raya, Pemadam)"
            className="inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-1.5 sm:py-2 rounded-lg bg-[#E87A3E] hover:bg-[#F08950] border border-[#E87A3E] text-xs font-semibold text-[#181411] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#FAF6F0]"
          >
            <MapIcon className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline">Peta Kota</span>
            <span className="sm:hidden">Peta</span>
          </button>

          {/* Always-accessible 1-tap Camera Mode Switcher (Locked 2.5D <-> Free Orbit 3D) */}
          <button
            type="button"
            onClick={() =>
              handleChangeCameraMode(cameraMode === 'locked25d' ? 'orbit3d' : 'locked25d')
            }
            aria-label={
              cameraMode === 'locked25d'
                ? 'Buka kunci kamera ke mode Orbit 3D'
                : 'Kunci kembali kamera ke mode 2.5D'
            }
            title={
              cameraMode === 'locked25d'
                ? 'Ketuk untuk memutar kamera bebas (Orbit 3D)'
                : 'Ketuk untuk mengunci kamera sejajar latar 2D'
            }
            className={`inline-flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 sm:py-2 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#E87A3E] ${
              cameraMode === 'orbit3d'
                ? 'bg-[#E87A3E] hover:bg-[#F08950] text-[#181411] border-[#E87A3E] font-semibold'
                : 'bg-[#181411]/[0.90] hover:bg-[#26201C] text-[#FAF6F0] border-[#FAF6F0]/14'
            }`}
          >
            {cameraMode === 'orbit3d' ? (
              <>
                <Orbit className="w-3.5 h-3.5 shrink-0" />
                <span className="sm:hidden">3D</span>
                <span className="hidden sm:inline">Orbit 3D</span>
              </>
            ) : (
              <>
                <Lock className="w-3.5 h-3.5 text-[#E87A3E] shrink-0" />
                <span className="sm:hidden">2.5D</span>
                <span className="hidden sm:inline">Kunci 2.5D</span>
              </>
            )}
          </button>

          {/* Brand-new Seamless 360° Connected Room Mode (all 4 POV walls stitched into one continuous room) */}
          <button
            type="button"
            data-testid="btn-mode-panorama360"
            aria-pressed={cameraMode === 'panorama360'}
            onClick={() =>
              handleChangeCameraMode(cameraMode === 'panorama360' ? 'locked25d' : 'panorama360')
            }
            aria-label={
              cameraMode === 'panorama360'
                ? 'Keluar dari mode Ruang 360 derajat'
                : 'Aktifkan mode Ruang 360 derajat menyambung'
            }
            title="Mode Ruang 360° — semua 4 dinding tersambung mulus, geser bebas 360° atau klik Depan/Samping/Balik"
            className={`inline-flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 sm:py-2 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#76E3A1] ${
              cameraMode === 'panorama360'
                ? 'bg-[#76E3A1] hover:bg-[#8BEDB2] text-[#181411] border-[#76E3A1]'
                : 'bg-[#181411]/[0.90] hover:bg-[#26201C] text-[#9BF0BD] border-[#76E3A1]/45'
            }`}
          >
            <Compass className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline">Ruang 360°</span>
            <span className="sm:hidden">360°</span>
          </button>

          {/* True Full 3D Living Room & Backyard Garden Mode */}
          <button
            type="button"
            data-testid="btn-mode-full3d"
            aria-pressed={cameraMode === 'full3d'}
            onClick={() =>
              handleChangeCameraMode(cameraMode === 'full3d' ? 'locked25d' : 'full3d')
            }
            aria-label={
              cameraMode === 'full3d'
                ? 'Keluar dari mode Ruangan Full 3D'
                : 'Aktifkan mode Ruangan Full 3D dengan latar & tekstur 3D'
            }
            title={`Mode Full 3D (semua ${ROOM_PLATES.length} ruangan) — bangunan 3D penuh, tekstur storybook, dan taman 3D`}
            className={`inline-flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 sm:py-2 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#7CC8FF] ${
              cameraMode === 'full3d'
                ? 'bg-[#7CC8FF] hover:bg-[#96D4FF] text-[#181411] border-[#7CC8FF]'
                : 'bg-[#181411]/[0.90] hover:bg-[#26201C] text-[#A4D8FF] border-[#7CC8FF]/45'
            }`}
          >
            <Box className="w-3.5 h-3.5 shrink-0" />
            <span>Full 3D</span>
          </button>

          {/* Explorable Open-World 3D Halo Town Mode (Walk Outside, Clouds & Sky!) */}
          <button
            type="button"
            data-testid="btn-mode-town3d"
            aria-pressed={cameraMode === 'town3d'}
            onClick={() =>
              handleChangeCameraMode(cameraMode === 'town3d' ? 'full3d' : 'town3d')
            }
            aria-label={
              cameraMode === 'town3d'
                ? 'Masuk ke interior Full 3D'
                : 'Jalan-jalan di Peta Kota 3D luar ruangan'
            }
            title="Peta 3D — jalan-jalan bebas di luar ruangan Kota Halo lengkap dengan langit, awan 3D & semua bangunan"
            className={`inline-flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 sm:py-2 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#FFE082] ${
              cameraMode === 'town3d'
                ? 'bg-[#FFE082] hover:bg-[#FFEA9E] text-[#181411] border-[#FFE082]'
                : 'bg-[#181411]/[0.90] hover:bg-[#26201C] text-[#FFE082] border-[#FFE082]/45'
            }`}
          >
            <Compass className="w-3.5 h-3.5 shrink-0" />
            <span>Peta 3D</span>
          </button>

          {/* Bing 3D Tactile Stop-Motion / Plush CGI Visual Style Toggle */}
          <button
            type="button"
            data-testid="btn-style-bing3d"
            aria-pressed={renderStyle === 'bing3d'}
            onClick={() =>
              setRenderStyle((prev) => (prev === 'bing3d' ? 'flat2d' : 'bing3d'))
            }
            aria-label={
              renderStyle === 'bing3d'
                ? 'Kembali ke gaya Bluey 2D'
                : 'Aktifkan gaya 3D lembut ala kartun Bing'
            }
            title="Gaya Bing 3D — tekstur kain flanel & kayu hangat, pencahayaan miniatur stop-motion lembut tanpa garis tinta"
            className={`inline-flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 sm:py-2 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#F5B971] ${
              renderStyle === 'bing3d'
                ? 'bg-[#F5B971] hover:bg-[#F9CA8C] text-[#181411] border-[#F5B971]'
                : 'bg-[#181411]/[0.90] hover:bg-[#26201C] text-[#F5C78E] border-[#F5B971]/45'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
            <span>Bing 3D</span>
          </button>

          {/* Story Director Mode (Multi-Beat Timeline + Indonesian Lip-Sync + Dialogue Examples) */}
          <button
            type="button"
            data-testid="btn-mode-director"
            aria-pressed={directorOpen}
            onClick={handleToggleDirectorMode}
            aria-label={
              directorOpen
                ? 'Tutup Mode Sutradara Cerita'
                : 'Buka Mode Sutradara dengan contoh episode dialog dan timeline animasi'
            }
            title="Mode Sutradara — putar & edit 3 contoh episode animasi lengkap dengan dialog Indonesia, lip-sync otomatis, ekspresi & perpindahan kamera"
            className={`inline-flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 sm:py-2 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#E87A3E] ${
              directorOpen
                ? 'bg-[#E87A3E] hover:bg-[#F28C55] text-[#181411] border-[#E87A3E]'
                : 'bg-[#181411]/[0.90] hover:bg-[#26201C] text-[#FFD2A6] border-[#E87A3E]/55'
            }`}
          >
            <Clapperboard className="w-3.5 h-3.5 shrink-0" />
            <span>Sutradara</span>
          </button>

          <button
            type="button"
            onClick={handleToggleRecordVideo}
            aria-pressed={isRecordingVideo}
            aria-label={isRecordingVideo ? 'Hentikan rekaman video WebM' : 'Rekam video shot WebM'}
            title={
              isRecordingVideo
                ? 'Ketuk untuk berhenti dan unduh video WebM'
                : 'Rekam video shot Dikejar Bola di lokasi ini (otomatis simpan file .webm)'
            }
            className={`inline-flex items-center justify-center gap-1.5 px-2 sm:px-2.5 py-1.5 sm:py-2 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#E87A3E] ${
              isRecordingVideo
                ? 'bg-[#C93B2B] hover:bg-[#DC4837] text-[#FAF6F0] border-[#F28B7D] font-semibold'
                : 'bg-[#181411]/[0.90] hover:bg-[#26201C] text-[#FAF6F0] border-[#FAF6F0]/14'
            }`}
          >
            {isRecordingVideo ? (
              <>
                <Square className="w-3 h-3 fill-current shrink-0" />
                <span>Stop</span>
              </>
            ) : (
              <>
                <Video className="w-3.5 h-3.5 text-[#76E3A1] shrink-0" />
                <span className="2xl:hidden">Rekam</span>
                <span className="hidden 2xl:inline">Rekam Video</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleDownloadSnapshot}
            aria-label="Simpan gambar PNG"
            className="inline-flex items-center justify-center gap-1.5 px-2 sm:px-2.5 py-1.5 sm:py-2 rounded-lg bg-[#181411]/[0.90] hover:bg-[#26201C] border border-[#FAF6F0]/14 text-xs font-medium text-[#FAF6F0] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#E87A3E]"
          >
            <Download className="w-3.5 h-3.5 text-[#E87A3E] shrink-0" />
            <span className="2xl:hidden">PNG</span>
            <span className="hidden 2xl:inline">Simpan PNG</span>
          </button>
          </div>
        </div>
        </details>
        </header>
        <div className="studio-mode-switch" role="group" aria-label="Mode tampilan">
          <button type="button" className="studio-small-button" aria-pressed={cameraMode === 'full3d'}
            onClick={() => handleChangeCameraMode('full3d')}>Full 3D</button>
          <button type="button" className="studio-small-button" aria-pressed={cameraMode === 'locked25d'}
            onClick={() => handleChangeCameraMode('locked25d')}>2.5D</button>
          <button type="button" className="studio-small-button" aria-pressed={cameraMode === 'town3d'}
            onClick={() => handleChangeCameraMode('town3d')}>Kota Halo</button>
          <button type="button" className="studio-small-button" aria-pressed={directorOpen}
            onClick={handleToggleDirectorMode}>Sutradara</button>
        </div>
        {!directorOpen && cameraMode !== 'town3d' && (
          <nav className="studio-scene-nav" aria-label="Navigasi scene">
            <button type="button" className="studio-small-button" onClick={() => handleStepRoomScene('prev')}>
              <ChevronLeft size={15} /> Sebelumnya
            </button>
            <button type="button" className="studio-small-button" onClick={() => handleStepRoomScene('next')}>
              Berikutnya <ChevronRight size={15} />
            </button>
          </nav>
        )}
      {/* Floating Quick Studio Popover for Draggable Stage Lights */}
      {lightsPopoverOpen && !worldMapOpen && (
        <aside
          data-testid="stage-lights-popover"
          aria-label="Pengaturan Lampu Panggung"
          className="studio-lights-panel"
        >
          <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-[#FAF6F0]/10">
            <span className="text-xs font-semibold text-[#FAF6F0]">
              Kontrol Pencahayaan Panggung
            </span>
            <button
              type="button"
              data-testid="btn-close-lights-popover"
              onClick={() => setLightsPopoverOpen(false)}
              aria-label="Tutup panel lampu"
              className="p-1 rounded-md text-[#B8ADA0] hover:text-[#FAF6F0] hover:bg-[#2A231E] transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <StageLightsPanel
            settings={stageLights}
            compact
            onToggleEnabled={handleToggleStageLightsEnabled}
            onToggleHandles={handleToggleStageLightHandles}
            onSelectLight={handleSelectStageLight}
            onPatchLight={handlePatchStageLight}
            onAddLight={handleAddStageLight}
            onRemoveLight={handleRemoveStageLight}
            onApplyPreset={handleApplyStageLightPreset}
          />
        </aside>
      )}

        <div className="studio-inline-tools">
      {/* Floating On-Stage Selected 3D Item Transform Editor (Move / Rotate / Scale / Color / Swap) */}
      {selectedPropInstance && !activeOneShot && !worldMapOpen && (
        <PropTransformToolbar
          selectedProp={selectedPropInstance}
          totalCount={propInstances.length}
          onUpdateTransform={handleUpdatePropTransform}
          onRotateByDeg={handleRotatePropByDeg}
          onSwapType={handleSwapPropType}
          onDuplicate={handleDuplicateProp}
          onReset={handleResetPropTransform}
          onRemove={handleRemovePropInstance}
          onClose={() => setSelectedPropUid(null)}
        />
      )}

      {/* Floating On-Stage Selected Default Room 3D Item Editor (Move / Rotate / Scale / Hide / Reset) */}
      {!selectedPropInstance &&
        selectedDefaultItemInfo &&
        selectedDefaultItemState &&
        !activeOneShot &&
        !worldMapOpen && (
          <DefaultRoomItemToolbar
            item={selectedDefaultItemInfo}
            state={selectedDefaultItemState}
            onUpdateTransform={handleUpdateDefaultItemTransform}
            onRotateByDeg={handleRotateDefaultItemByDeg}
            onToggleHidden={handleToggleDefaultItemHidden}
            onReset={handleResetDefaultItem}
            onClose={() => setSelectedDefaultItemId(null)}
          />
        )}

      {/* Full 3D Interactive Room Exit & Sibling Doors Navigation Bar */}
      {cameraMode === 'full3d' && !activeOneShot && !worldMapOpen && !directorOpen && (
        <RoomDoorNavBar
          roomPlateId={roomPlateId}
          haloHouseCutawayView={haloHouseCutawayView}
          onChangeHaloHouseCutawayView={(view) => {
            setHaloHouseCutawayView(view);
            engineRef.current?.setHaloHouseCutawayView(view);
          }}
          onExitToTown3D={() => {
            setActiveOneShot(null);
            setSelectedDefaultItemId(null);
            setCameraMode('town3d');
          }}
          onSwitchSiblingRoom={(targetRoomId) => {
            const plate = ROOM_PLATES.find((r) => r.id === targetRoomId);
            if (plate) {
              const frontPov = getRoomPov(plate.id, 'front');
              setRoomPlateId(plate.id);
              setRoomPovId('front');
              setPrimaryBgUrl(frontPov.url);
              setUsingFallbackBg(false);
              setBgBlockedNotice(false);
              setGroundOffsetY(plate.defaultGroundOffsetY);
            }
            if (isHaloHouseRoom(targetRoomId)) {
              setHaloHouseCutawayView('interior');
              if (targetRoomId === roomPlateId && haloHouseCutawayView !== 'interior') {
                engineRef.current?.setHaloHouseCutawayView('interior');
              }
            }
            setActiveOneShot(null);
            setSelectedDefaultItemId(null);
            setCameraMode('full3d');
          }}
        />
      )}

        </div>
        <div ref={setStudioPanelHost} className="studio-panel-content" />
        </div>
      </aside>

      {/* Mobile Collapsible Quick Shot Strip (on-demand only so mobile sticky height stays minimal) */}
      {mobileShotsOpen && (
        <div
          role="region"
          aria-label="Pilihan shot kamera cepat"
          className="md:hidden fixed top-[58px] left-2.5 right-2.5 z-20 p-1.5 rounded-xl bg-[#181411]/[0.95] border border-[#FAF6F0]/14 shadow-lg"
        >
          <div className="flex items-center gap-1.5 overflow-x-auto studio-scroll pb-0.5">
            {activeRoomPovs.map((pov) => {
              const isPovActive = roomPovId === pov.id;
              return (
                <button
                  key={pov.id}
                  type="button"
                  aria-pressed={isPovActive}
                  onClick={() => handleSelectRoomPov(pov.id)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 border transition-colors ${
                    isPovActive
                      ? 'bg-[#FAF6F0] text-[#181411] border-[#FAF6F0] font-semibold'
                      : 'bg-[#241E1A] text-[#F5D2A8] border-[#E87A3E]/35'
                  }`}
                >
                  {pov.shortLabel}
                </button>
              );
            })}
            <span className="w-px h-4 bg-[#FAF6F0]/15 shrink-0" aria-hidden="true" />
            <button
              type="button"
              aria-pressed={activeOneShot === 'ball_chase'}
              onClick={handleToggleBallChaseShot}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 border transition-colors ${
                activeOneShot === 'ball_chase'
                  ? 'bg-[#76E3A1] text-[#181411] border-[#76E3A1]'
                  : 'bg-[#1B2B22] text-[#9BF0BD] border-[#76E3A1]/50'
              }`}
            >
              <Video className="w-3 h-3" />
              <span>Dikejar Bola</span>
            </button>
            <button
              type="button"
              aria-pressed={activeOneShot === 'bed_toss'}
              onClick={handleToggleBedTossShot}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 border transition-colors ${
                activeOneShot === 'bed_toss'
                  ? 'bg-[#9BB7F0] text-[#181411] border-[#9BB7F0]'
                  : 'bg-[#1B2332] text-[#BFD4FF] border-[#9BB7F0]/50'
              }`}
            >
              <Clapperboard className="w-3 h-3" />
              <span>Terbang Kasur</span>
            </button>
            <button
              type="button"
              aria-pressed={activeOneShot === 'stairs_to_sofa'}
              onClick={handleToggleStairsOneShot}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 border transition-colors ${
                activeOneShot === 'stairs_to_sofa'
                  ? 'bg-[#E87A3E] text-[#181411] border-[#E87A3E] font-semibold'
                  : 'bg-[#241E1A] text-[#F7B186] border-[#E87A3E]/45'
              }`}
            >
              <Clapperboard className="w-3 h-3" />
              <span>Tangga→Sofa</span>
            </button>
            {SHOT_PRESETS.map((shot) => {
              const isSelected = activeShot === shot.id;
              return (
                <button
                  key={shot.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => handleSelectCameraPreset(shot.id)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 border transition-colors ${
                    isSelected
                      ? 'bg-[#E87A3E] text-[#181411] border-[#E87A3E] font-semibold'
                      : 'bg-[#241E1A] text-[#E9DFD3] border-[#FAF6F0]/10'
                  }`}
                >
                  {shot.shortLabel}
                </button>
              );
            })}
            <button
              type="button"
              aria-pressed={autoShot}
              onClick={handleToggleAutoShot}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 border transition-colors ${
                autoShot
                  ? 'bg-[#FAF6F0] text-[#181411] border-[#FAF6F0] font-semibold'
                  : 'bg-[#241E1A] text-[#E87A3E] border-[#E87A3E]/40'
              }`}
            >
              <Repeat className="w-3 h-3" />
              <span>Auto</span>
            </button>
          </div>
        </div>
      )}

      {/* Notice when external URL fails */}
      {bgBlockedNotice && !loadingState.loading && !errorMessage && (
        <div
          role="status"
          className="fixed top-4 left-1/2 -translate-x-1/2 z-30 inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#181411]/[0.94] border border-[#E87A3E]/45 text-xs text-[#E9DFD3] shadow-lg max-w-[68vw]"
        >
          <span className="truncate">
            Tautan gambar diblokir — <strong className="text-[#FAF6F0]">Ctrl+V</strong>, tarik file, atau unggah:
          </span>
          <button
            type="button"
            onClick={() => quickBgFileRef.current?.click()}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#E87A3E] hover:bg-[#F08950] text-[#181411] font-semibold whitespace-nowrap shrink-0"
          >
            <Upload className="w-3 h-3" />
            <span>Unggah Latar</span>
          </button>
          <button
            type="button"
            onClick={() => setBgBlockedNotice(false)}
            aria-label="Tutup pemberitahuan latar"
            className="p-0.5 text-[#B8ADA0] hover:text-[#FAF6F0] shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Transient Loading Indicator */}
      {loadingState.loading && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-16 left-1/2 -translate-x-1/2 z-30 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#181411]/[0.94] border border-[#FAF6F0]/16 text-xs text-[#FAF6F0] shadow-lg"
        >
          <Loader2 className="w-3.5 h-3.5 animate-spin text-[#E87A3E]" />
          <span>{loadingState.label || 'Memuat karakter...'}</span>
        </div>
      )}

      {/* Deterministic Offline FFmpeg Render Progress HUD */}
      {renderProgress && (
        <div
          data-testid="render-progress-hud"
          role="status"
          aria-live="polite"
          className="fixed top-16 left-1/2 -translate-x-1/2 z-40 w-[min(92vw,420px)] rounded-xl bg-[#181411]/[0.96] border border-[#76E3A1]/45 px-4 py-3 text-xs text-[#FAF6F0] shadow-2xl"
        >
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <span className="font-semibold text-[#9BF0BD] truncate">
              {renderProgress.phase === 'encoding'
                ? 'Menyelesaikan encoding H.264 MP4...'
                : renderProgress.phase === 'starting'
                  ? 'Menyiapkan FFmpeg...'
                  : `Render Offline ${renderProgress.frameIndex}/${renderProgress.totalFrames}`}
            </span>
            <button
              type="button"
              onClick={handleCancelRender}
              className="px-2 py-0.5 rounded-md bg-[#C93B2B] hover:bg-[#DF4937] text-[#FAF6F0] font-semibold shrink-0"
            >
              Batal
            </button>
          </div>
          <div className="w-full h-2 rounded-full bg-[#2E2722] overflow-hidden mb-1.5">
            <div
              className="h-full bg-[#76E3A1] transition-all duration-150"
              style={{width: `${Math.min(100, Math.max(0, renderProgress.percent))}%`}}
            />
          </div>
          <div className="flex items-center justify-between text-[11px] text-[#BFB3A6] font-mono-tabular">
            <span>
              {renderProgress.width}×{renderProgress.height} · {renderProgress.fps}fps ·{' '}
              {renderProgress.steppedMode === 'characters'
                ? 'On-Twos 12fps'
                : renderProgress.steppedMode === 'full'
                  ? 'Full 12fps'
                  : 'Halus'}
            </span>
            <span>
              {renderProgress.percent}%
              {renderProgress.phase === 'rendering' && renderProgress.etaSec > 0.5
                ? ` · ETA ${Math.ceil(renderProgress.etaSec)}d`
                : ''}
            </span>
          </div>
        </div>
      )}

      {/* Render Completed Toast */}
      {renderToast && !renderProgress && (
        <div
          role="status"
          className="fixed top-16 left-1/2 -translate-x-1/2 z-40 inline-flex items-center gap-2.5 px-4 py-2 rounded-lg bg-[#1C2E24]/[0.96] border border-[#76E3A1]/45 text-xs text-[#DCFCE7] shadow-lg max-w-[92vw]"
        >
          <span>{renderToast}</span>
          <button
            type="button"
            onClick={() => setRenderToast(null)}
            aria-label="Tutup notifikasi render"
            className="p-0.5 hover:text-white"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Dismissible Error Banner */}
      {errorMessage && (
        <div
          role="alert"
          className="fixed top-16 left-1/2 -translate-x-1/2 z-30 inline-flex items-center gap-2.5 px-4 py-2 rounded-lg bg-[#4A1C16]/[0.96] border border-[#F28B7D]/40 text-xs text-[#FAF6F0] shadow-lg max-w-[90vw]"
        >
          <span>{errorMessage}</span>
          <button
            type="button"
            onClick={() => setErrorMessage(null)}
            aria-label="Tutup pesan kesalahan"
            className="p-0.5 hover:text-[#F7B186]"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Layer 3: Explorable 3D Town HUD OR Story Director Timeline Dock OR Unified Collapsible Bottom Studio Dock */}
      {studioPanelHost && createPortal(cameraMode === 'town3d' ? (
        <Town3DHud
          townState={town3dState}
          activeCharacterName={selectedActor?.character.name ?? 'Popo'}
          onWalkInput={(dx, dz, sprint) => engineRef.current?.setTownWalkInput(dx, dz, sprint)}
          onTeleportLandmark={(id) => engineRef.current?.teleportTownToLandmark(id)}
          onEnterRoom={handleEnterTownRoom}
          onEnterStorybookHouse={(houseId) => engineRef.current?.enterStorybookHouse(houseId)}
          onExitStorybookHouse={() => engineRef.current?.exitStorybookHouse()}
          onSetStorybookViewMode={(viewMode) => engineRef.current?.setStorybookHouseViewMode(viewMode)}
          onSelectStorybookRoom={(roomId) => engineRef.current?.selectStorybookHouseRoom(roomId)}
          onSetStorybookPov={(povId) => engineRef.current?.setStorybookHousePov(povId)}
          onChangeCameraView={(view) => engineRef.current?.setTownCameraView(view)}
          onEnterFireTruck={() => engineRef.current?.enterFireTruck()}
          onToggleFireSiren={() => engineRef.current?.toggleFireSiren()}
          onToggleFireLadder={() => engineRef.current?.toggleFireLadder()}
          onEnterPoliceCar={() => engineRef.current?.enterPoliceCar()}
          onTogglePoliceSiren={() => engineRef.current?.togglePoliceSiren()}
          onHonkVehicleHorn={() => engineRef.current?.honkVehicleHorn()}
          onEnterCityBus={() => engineRef.current?.enterCityBus()}
          onToggleBusCameraMode={() => engineRef.current?.toggleBusCameraMode()}
          onTeleportDinoPlayground={() => engineRef.current?.teleportToDinoPlayground()}
          onStartDinoAttraction={(attrId) => engineRef.current?.startDinoAttraction(attrId)}
          onStopTownActivity={() => engineRef.current?.stopTownActivity()}
        />
      ) : directorOpen ? (
        <StoryDirectorPanel
          episodes={directorEpisodes}
          activeEpisode={activeDirectorEpisode}
          activeFrame={activeDirectorFrame}
          timeSec={directorTimeSec}
          isPlaying={directorPlaying}
          muted={directorMuted}
          isRecording={isRecordingVideo}
          ffmpegAvailable={Boolean(ffmpegCaps?.available)}
          renderProgress={renderProgress}
          renderSummary={`${renderConfig.resolution} · ${renderConfig.fps}fps · ${
            renderConfig.steppedMode === 'characters'
              ? 'On-Twos 12fps'
              : renderConfig.steppedMode === 'full'
                ? 'Full 12fps'
                : 'Halus'
          }`}
          actions={actions}
          expanded={directorEditorExpanded}
          onToggleExpanded={() => setDirectorEditorExpanded((e) => !e)}
          onSelectEpisode={handleSelectDirectorEpisode}
          onTogglePlay={() => {
            setDirectorPlaying((p) => {
              if (p) {
                storyAudioRef.current?.stopSpeech();
              } else {
                lastDirectorBeatKeyRef.current = '';
              }
              return !p;
            });
          }}
          onRestart={() => {
            lastDirectorBeatKeyRef.current = '';
            storyAudioRef.current?.stopSpeech();
            setDirectorTimeSec(0);
            setDirectorPlaying(true);
          }}
          onSeek={(t) => {
            lastDirectorBeatKeyRef.current = '';
            storyAudioRef.current?.stopSpeech();
            setDirectorTimeSec(t);
          }}
          onToggleMute={() => setDirectorMuted((m) => !m)}
          onRecordEpisode={handleRecordDirectorEpisode}
          onResetEpisode={handleResetDirectorEpisode}
          onUpdateBeat={handleUpdateDirectorBeat}
          onAddBeat={handleAddDirectorBeat}
          onDeleteBeat={handleDeleteDirectorBeat}
          onClose={handleToggleDirectorMode}
        />
      ) : (
        <ControlDock
          embedded
          collapsed={dockCollapsed}
          onToggleCollapse={() => setDockCollapsed((c) => !c)}
          activeTab={activeTab}
          onSelectTab={handleSelectTab}
          actors={actors}
          selectedActorUid={selectedActorUid}
          onSelectActor={setSelectedActorUid}
          onSwitchActorCharacter={handleSwitchActorCharacter}
          onAddActor={handleAddActor}
          onRemoveActor={handleRemoveActor}
          onUpdateActorTransform={handleUpdateActorTransform}
          onApplyCastPreset={handleApplyCastPreset}
          actions={actions}
          telemetry={telemetry}
          isPlaying={isPlaying}
          onTogglePlay={() => setIsPlaying((p) => !p)}
          playbackSpeed={playbackSpeed}
          onChangeSpeed={setPlaybackSpeed}
          stepped12fps={stepped12fps}
          onToggleStepped12fps={() => setStepped12fps((s) => !s)}
          onSeek={handleSeek}
          onSelectAction={handleSelectAction}
          onApplyExpressionPreset={handleApplyExpressionPreset}
          onChangeMorphWeight={handleChangeMorphWeight}
          onResetMorphs={handleResetMorphs}
          onChangeHandPose={handleChangeHandPose}
          autoBlink={autoBlink}
          onToggleAutoBlink={() => setAutoBlink((b) => !b)}
          renderStyle={renderStyle}
          onChangeRenderStyle={setRenderStyle}
          outlineThickness={outlineThickness}
          onChangeOutlineThickness={setOutlineThickness}
          coloredLineArt={coloredLineArt}
          onChangeColoredLineArt={setColoredLineArt}
          groundOffsetY={groundOffsetY}
          onChangeGroundOffsetY={setGroundOffsetY}
          shadowOpacity={shadowOpacity}
          onChangeShadowOpacity={setShadowOpacity}
          activeProps={activeProps}
          propInstances={propInstances}
          selectedPropUid={selectedPropUid}
          onSelectPropInstance={handleSelectPropInstanceFromUi}
          onRemovePropInstance={handleRemovePropInstance}
          onToggleProp={handleToggleProp}
          onEnableProps={handleEnableProps}
          onApplyPropPack={handleApplyPropPack}
          onClearProps={handleClearProps}
          defaultRoomItems={defaultRoomItems}
          defaultItemOverrides={activeDefaultItemOverrides}
          selectedDefaultItemId={selectedDefaultItemId}
          onSelectDefaultItem={handleSelectDefaultItemFromUi}
          onToggleDefaultItemHidden={handleToggleDefaultItemHidden}
          onResetAllDefaultItems={handleResetAllDefaultItems}
          onSelectCameraPreset={handleSelectCameraPreset}
          activeShot={activeShot}
          autoShot={autoShot}
          onToggleAutoShot={handleToggleAutoShot}
          activeOneShot={activeOneShot}
          onToggleStairsOneShot={handleToggleStairsOneShot}
          onToggleBallChaseShot={handleToggleBallChaseShot}
          onToggleBedTossShot={handleToggleBedTossShot}
          isRecordingVideo={isRecordingVideo}
          onToggleRecordVideo={handleToggleRecordVideo}
          ffmpegAvailable={Boolean(ffmpegCaps?.available)}
          renderConfig={renderConfig}
          onPatchRenderConfig={handlePatchRenderConfig}
          renderSourceMode={renderSourceMode}
          onChangeRenderSourceMode={setRenderSourceMode}
          renderProgress={renderProgress}
          onDownloadMultiShotSheet={handleDownloadMultiShotSheet}
          roomPlateId={roomPlateId}
          onSelectRoomPlate={handleSelectRoomPlate}
          roomPovId={roomPovId}
          roomPovs={activeRoomPovs}
          onSelectRoomPov={handleSelectRoomPov}
          onOpenWorldMap={() => setWorldMapOpen(true)}
          hybridPropMode={hybridPropMode}
          onChangeHybridPropMode={setHybridPropMode}
          manualSquish={manualSquish}
          onChangeManualSquish={setManualSquish}
          onPulseSofaBounce={handlePulseSofaBounce}
          onToggleSitOnSofa={handleToggleSitOnSofa}
          isSelectedActorSeated={(selectedActor?.seatY ?? 0) > 0.05}
          doorsOpen={doorsOpen}
          onToggleDoorsOpen={() => setDoorsOpen((d) => !d)}
          colorManagement={colorManagement}
          onChangeColorManagement={setColorManagement}
          colorGrade={colorGrade}
          onSelectColorGradePreset={handleSelectColorGradePreset}
          onPatchColorGrade={handlePatchColorGrade}
          onResetColorGrade={handleResetColorGrade}
          timeOfDay={timeOfDay}
          isRoomOutdoor={isCurrentRoomOutdoor}
          onSelectTimeOfDay={handleSelectTimeOfDay}
          onPatchTimeOfDay={handlePatchTimeOfDay}
          stageLights={stageLights}
          onToggleStageLightsEnabled={handleToggleStageLightsEnabled}
          onToggleStageLightHandles={handleToggleStageLightHandles}
          onSelectStageLight={handleSelectStageLight}
          onPatchStageLight={handlePatchStageLight}
          onAddStageLight={handleAddStageLight}
          onRemoveStageLight={handleRemoveStageLight}
          onApplyStageLightPreset={handleApplyStageLightPreset}
          cameraLensMm={cameraLensMm}
          onChangeCameraLensMm={setCameraLensMm}
          cameraMode={cameraMode}
          onChangeCameraMode={handleChangeCameraMode}
          bgUrlInput={primaryBgUrl}
          bgFit={bgFit}
          onApplyBgUrl={handleApplyBgUrl}
          onUploadBgFile={handleUploadBgFile}
          onChangeBgFit={setBgFit}
        />
      ), studioPanelHost)}

      {/* Layer 4: Interactive 2.5D Town World Map Modal */}
      <WorldMapModal
        open={worldMapOpen}
        activeRoomPlateId={roomPlateId}
        activeRoomPovId={roomPovId}
        onClose={() => setWorldMapOpen(false)}
        onOpenTown3D={() => handleChangeCameraMode('town3d')}
        onSelectRoom={(id, povId) => {
          handleSelectRoomPlate(id, povId ?? 'front');
          setWorldMapOpen(false);
        }}
      />
    </main>
  );
}
