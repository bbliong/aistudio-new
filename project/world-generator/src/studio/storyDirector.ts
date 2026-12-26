import {
  CameraPresetId,
  HandShapeName,
  RoomPlateId,
  StageCameraMode,
  StagePropId,
} from './catalog';
import {clampNumber, getPresetMorphWeights} from './stageLogic';
import type {OneShotFaceRigState} from './oneShotChoreography';

export type StoryMoodId =
  | 'joy'
  | 'curious'
  | 'laugh'
  | 'cry'
  | 'angry'
  | 'shy'
  | 'excited'
  | 'smug'
  | 'surprised';

export type StorySfxId =
  | 'none'
  | 'pop'
  | 'boing'
  | 'giggle'
  | 'gasp'
  | 'sparkle'
  | 'cheer'
  | 'footstep';

export type StoryLookTarget = 'camera' | 'speaker' | 'left' | 'right' | 'prop' | string;

/**
 * Procedural 12-Principles cartoon motion overlay layered on top of skeletal clips:
 * adds squash-and-stretch, anticipation, locomotion hop, body lean, and lively follow-through.
 */
export type StoryMotionStyle =
  | 'idle_talk'
  | 'walk_bounce'
  | 'sprint_chase'
  | 'kick_super'
  | 'hop_cheer'
  | 'gasp_recoil'
  | 'spin_joy'
  | 'peek_search'
  | 'shy_wiggle'
  | 'dance_groove';

export interface StoryCastMember {
  uid: string;
  characterId: string;
  roleLabel: string;
  voicePitch: number;
  voiceRate: number;
  initialX: number;
  initialZ: number;
  initialRotY: number;
  scaleMultiplier?: number;
}

export interface StoryActorCue {
  actionName: string;
  expressionId: string;
  /** Optional layered facial clip from halo_face_anims.glb (FACE_01..FACE_80) for Halo cats */
  faceLayerClip?: string | null;
  handLeft?: HandShapeName;
  handRight?: HandShapeName;
  lookAt?: StoryLookTarget;
  /** Procedural Bluey cartoon acting style (bounce, squash-stretch, lean, anticipation) */
  motionStyle?: StoryMotionStyle;
  /** Playback speed multiplier for the skeletal clip during this beat (e.g. 1.25 for energetic runs) */
  clipSpeed?: number;
  /** Optional floor movement within this beat */
  moveFrom?: {x: number; z: number; rotY?: number};
  moveTo?: {x: number; z: number; rotY?: number};
}

export type StoryPropMotionMode =
  | 'static'
  | 'roll'
  | 'kick_arc_bounce'
  | 'pop_reveal'
  | 'orbit_celebrate'
  | 'peek_wiggle';

export interface StoryPropCue {
  propId: StagePropId;
  visible?: boolean;
  mode: StoryPropMotionMode;
  from: {x: number; y: number; z: number};
  to: {x: number; y: number; z: number};
  /** Peak arc height in world meters for jumps/kicks/reveals */
  arcHeight?: number;
  /** Normalized beat progress [0..1] when launch/kick starts (for anticipation sync) */
  triggerAt?: number;
  /** Spin velocity multiplier */
  spinSpeed?: number;
  scale?: number;
}

export interface StoryCameraCue {
  fromPos: [number, number, number];
  toPos: [number, number, number];
  fromTarget: [number, number, number];
  toTarget: [number, number, number];
  fromFov?: number;
  toFov?: number;
  /** Optional normalized progress [0..1] for comic camera impact shake */
  shakeAt?: number;
  shakeStrength?: number;
}

export interface StoryBeat {
  id: string;
  title: string;
  durationSec: number;
  startSec: number;
  endSec: number;
  speakerUid: string | null;
  dialogue: string;
  mood: StoryMoodId;
  cameraShot: CameraPresetId;
  cameraRig?: StoryCameraCue;
  sfx?: StorySfxId;
  propCues?: StoryPropCue[];
  actors: Record<string, StoryActorCue>;
}

export interface StoryEpisode {
  id: string;
  title: string;
  subtitle: string;
  roomPlateId: RoomPlateId;
  cameraMode: StageCameraMode;
  props: StagePropId[];
  durationSec: number;
  cast: StoryCastMember[];
  beats: StoryBeat[];
}

export interface LipSyncSample {
  active: boolean;
  progress: number;
  energy: number;
  weights: Record<string, number>;
}

export interface StoryPropFrameState {
  propId: StagePropId;
  visible: boolean;
  x: number;
  y: number;
  z: number;
  rotX: number;
  rotY: number;
  rotZ: number;
  scaleX: number;
  scaleY: number;
  scaleZ: number;
}

export interface StoryCameraFrameState {
  position: [number, number, number];
  target: [number, number, number];
  fovDeg: number;
  rollRad: number;
}

export interface StoryActorFrameState {
  uid: string;
  characterId: string;
  x: number;
  y: number;
  z: number;
  rotY: number;
  bodyPitchRad: number;
  bodyRollRad: number;
  squashX: number;
  squashY: number;
  squashZ: number;
  clipSpeed: number;
  actionName: string;
  faceLayerClip: string | null;
  morphWeights: Record<string, number>;
  faceRig: OneShotFaceRigState;
  handLeft: HandShapeName;
  handRight: HandShapeName;
  headYaw: number;
  headPitch: number;
  isSpeaking: boolean;
  speechEnergy: number;
}

export interface StoryDirectorFrame {
  episodeId: string;
  timeSec: number;
  durationSec: number;
  beatIndex: number;
  beat: StoryBeat;
  beatLocalTime: number;
  beatProgress: number;
  cameraShot: CameraPresetId;
  camera: StoryCameraFrameState | null;
  props: StoryPropFrameState[];
  subtitle: {
    speakerUid: string | null;
    speakerName: string;
    dialogue: string;
    mood: StoryMoodId;
    progress: number;
  } | null;
  actors: Record<string, StoryActorFrameState>;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clampNumber((x - edge0) / Math.max(1e-5, edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function easeInOutCubic(t: number): number {
  const u = clampNumber(t, 0, 1);
  return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
}

function easeOutBack(t: number): number {
  const u = clampNumber(t, 0, 1);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/**
 * Converts an Indonesian sentence into an ordered sequence of Halo 20-morph mouth viseme keys.
 * Preserves natural pauses on spaces and punctuation so lip-sync reads clearly at 12fps and 60fps.
 */
export function textToIndonesianVisemes(text: string): string[] {
  const clean = text.toLowerCase().trim();
  if (!clean) return [];
  const seq: string[] = [];

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    const next = clean[i + 1] ?? '';

    if (ch === ' ') {
      seq.push('REST');
      continue;
    }
    if (ch === ',' || ch === ';') {
      seq.push('REST', 'REST');
      continue;
    }
    if (ch === '.' || ch === '!' || ch === '?') {
      seq.push('REST', 'REST', 'REST');
      continue;
    }

    // Indonesian digraphs & diphthongs
    if (ch === 'n' && next === 'g') {
      seq.push('Mouth SZ');
      i += 1;
      continue;
    }
    if (ch === 'n' && next === 'y') {
      seq.push('Mouth I');
      i += 1;
      continue;
    }
    if (ch === 'a' && next === 'i') {
      seq.push('Mouth A', 'Mouth I');
      i += 1;
      continue;
    }
    if (ch === 'a' && next === 'u') {
      seq.push('Mouth A', 'Mouth U');
      i += 1;
      continue;
    }

    if (ch === 'a') seq.push('Mouth A');
    else if (ch === 'i' || ch === 'y') seq.push('Mouth I');
    else if (ch === 'u' || ch === 'w') seq.push('Mouth U');
    else if (ch === 'e') seq.push('Mouth E');
    else if (ch === 'o') seq.push('Mouth O');
    else if (ch === 'm' || ch === 'b' || ch === 'p') seq.push('Mouth MBP');
    else if (ch === 'f' || ch === 'v') seq.push('Mouth FV');
    else if (ch === 's' || ch === 'z' || ch === 'c' || ch === 'j') seq.push('Mouth SZ');
    else if (/[tdlnrkgh]/.test(ch)) seq.push('Jaw Mid');
  }

  return seq;
}

/**
 * Evaluates smooth Indonesian lip-sync mouth morph weights at `elapsedSec` within a dialogue beat.
 */
export function sampleIndonesianLipSync(
  text: string,
  elapsedSec: number,
  beatDurationSec: number,
  mood: StoryMoodId = 'joy',
): LipSyncSample {
  const seq = textToIndonesianVisemes(text);
  if (seq.length === 0) {
    return {active: false, progress: 1, energy: 0, weights: {}};
  }

  const leadIn = 0.1;
  const maxSpeakDur = Math.max(0.55, beatDurationSec - 0.28);
  const naturalDur = clampNumber(seq.length / 13.0, 0.75, maxSpeakDur);
  const speakTime = elapsedSec - leadIn;

  if (speakTime < 0 || speakTime > naturalDur) {
    return {
      active: false,
      progress: speakTime < 0 ? 0 : 1,
      energy: 0,
      weights: {},
    };
  }

  const progress = clampNumber(speakTime / naturalDur, 0, 1);
  const pos = progress * Math.max(0, seq.length - 1);
  const idxA = Math.floor(pos);
  const idxB = Math.min(seq.length - 1, idxA + 1);
  const blend = smoothstep(0, 1, pos - idxA);
  const keyA = seq[idxA];
  const keyB = seq[idxB];

  const edgeFade = Math.min(
    smoothstep(0, 0.08, speakTime),
    smoothstep(0, 0.12, naturalDur - speakTime),
  );
  const hasExclaim = text.includes('!');
  const intensityScale =
    mood === 'excited' || mood === 'laugh' || mood === 'angry' || hasExclaim ? 0.98 : 0.86;

  const weights: Record<string, number> = {};
  if (keyA && keyA !== 'REST') {
    weights[keyA] = clampNumber((weights[keyA] ?? 0) + (1 - blend) * intensityScale * edgeFade, 0, 1);
  }
  if (keyB && keyB !== 'REST') {
    weights[keyB] = clampNumber((weights[keyB] ?? 0) + blend * intensityScale * edgeFade, 0, 1);
  }

  const vowelOpen =
    (weights['Mouth A'] ?? 0) * 0.58 +
    (weights['Mouth O'] ?? 0) * 0.45 +
    (weights['Mouth E'] ?? 0) * 0.3;
  if (vowelOpen > 0.05) {
    weights['Jaw Mid'] = clampNumber(Math.max(weights['Jaw Mid'] ?? 0, vowelOpen), 0, 0.88);
  }

  const energy = clampNumber(
    Object.values(weights).reduce((sum, v) => sum + v, 0),
    0,
    1,
  );

  return {
    active: true,
    progress,
    energy,
    weights,
  };
}

/**
 * Recomputes continuous `startSec`, `endSec`, and total `durationSec` from beat durations.
 */
export function recomputeEpisodeTimings(episode: StoryEpisode): StoryEpisode {
  let cursor = 0;
  const beats = episode.beats.map((b) => {
    const dur = clampNumber(b.durationSec, 1.2, 12);
    const startSec = Math.round(cursor * 100) / 100;
    cursor += dur;
    const endSec = Math.round(cursor * 100) / 100;
    return {
      ...b,
      durationSec: Math.round(dur * 100) / 100,
      startSec,
      endSec,
    };
  });
  return {
    ...episode,
    durationSec: Math.round(cursor * 100) / 100,
    beats,
  };
}

function buildTimedEpisode(
  raw: Omit<StoryEpisode, 'durationSec' | 'beats'> & {
    beats: Array<Omit<StoryBeat, 'startSec' | 'endSec'>>;
  },
): StoryEpisode {
  return recomputeEpisodeTimings({
    ...raw,
    durationSec: 0,
    beats: raw.beats.map((b) => ({...b, startSec: 0, endSec: b.durationSec})),
  });
}

export const STORY_EPISODES: StoryEpisode[] = [
  // =========================================================================
  // EPISODE 1: Misteri Bintang Emas di Ruang Tamu (Living Room Detective Comedy)
  // =========================================================================
  buildTimedEpisode({
    id: 'misteri_bintang',
    title: 'Misteri Bintang Emas di Ruang Tamu',
    subtitle: 'Popo, Cupi & Bambang · Komedi detektif gaya Bluey',
    roomPlateId: 'living_stairs',
    cameraMode: 'full3d',
    props: ['star'],
    cast: [
      {
        uid: 'story_popo',
        characterId: 'popo',
        roleLabel: 'Popo',
        voicePitch: 1.48,
        voiceRate: 1.06,
        initialX: -1.1,
        initialZ: 0.28,
        initialRotY: 0.4,
      },
      {
        uid: 'story_cupi',
        characterId: 'cupi',
        roleLabel: 'Cupi',
        voicePitch: 1.26,
        voiceRate: 1.0,
        initialX: 0.55,
        initialZ: 0.16,
        initialRotY: -0.35,
      },
      {
        uid: 'story_bambang',
        characterId: 'bambang',
        roleLabel: 'Bambang',
        voicePitch: 0.86,
        voiceRate: 0.96,
        initialX: 1.55,
        initialZ: -0.35,
        initialRotY: -0.45,
      },
    ],
    beats: [
      {
        id: 'mb_1',
        title: 'Bintang Hilang!',
        durationSec: 3.6,
        speakerUid: 'story_popo',
        dialogue: 'Eh, Cupi! Kamu lihat bintang emasku tidak? Tadi aku taruh dekat sofa!',
        mood: 'curious',
        cameraShot: 'far',
        cameraRig: {
          fromPos: [-0.45, 1.52, 4.95],
          toPos: [-0.08, 1.42, 4.42],
          fromTarget: [-0.25, 0.95, 0.0],
          toTarget: [0.05, 0.96, 0.05],
          fromFov: 36,
          toFov: 34,
        },
        sfx: 'gasp',
        propCues: [
          {
            propId: 'star',
            mode: 'peek_wiggle',
            from: {x: 0.82, y: 0.42, z: -0.22},
            to: {x: 0.88, y: 0.48, z: -0.22},
            scale: 0.95,
          },
        ],
        actors: {
          story_popo: {
            actionName: 'AN_Popo_run_front_read',
            expressionId: 'curious',
            faceLayerClip: 'FACE_05_panicked_shock',
            handLeft: 'Buka',
            handRight: 'Tunjuk',
            lookAt: 'story_cupi',
            motionStyle: 'peek_search',
            clipSpeed: 1.2,
            moveFrom: {x: -1.75, z: 0.35, rotY: 0.58},
            moveTo: {x: -0.92, z: 0.25, rotY: 0.42},
          },
          story_cupi: {
            actionName: 'AN_Popo_06_sway',
            expressionId: 'smile',
            faceLayerClip: 'FACE_02_smug_sly',
            handLeft: 'Netral',
            handRight: 'Netral',
            lookAt: 'story_popo',
            motionStyle: 'shy_wiggle',
            moveFrom: {x: 0.55, z: 0.16, rotY: -0.35},
            moveTo: {x: 0.65, z: 0.14, rotY: -0.4},
          },
          story_bambang: {
            actionName: 'AN_Popo_25_glance',
            expressionId: 'curious',
            faceLayerClip: 'FACE_27_thinking_chin',
            lookAt: 'story_popo',
            motionStyle: 'idle_talk',
            moveFrom: {x: 1.68, z: -0.38, rotY: -0.52},
            moveTo: {x: 1.48, z: -0.32, rotY: -0.45},
          },
        },
      },
      {
        id: 'mb_2',
        title: 'Cupi Pura-Pura Polos',
        durationSec: 3.6,
        speakerUid: 'story_cupi',
        dialogue: 'Hmm... bintang emas? Aku nggak tahu tuh, mungkin lagi jalan-jalan sendiri!',
        mood: 'smug',
        cameraShot: 'medium',
        cameraRig: {
          fromPos: [0.32, 1.36, 4.18],
          toPos: [0.58, 1.28, 3.62],
          fromTarget: [0.25, 0.95, 0.12],
          toTarget: [0.52, 0.95, 0.12],
          fromFov: 34,
          toFov: 31,
        },
        sfx: 'pop',
        propCues: [
          {
            propId: 'star',
            mode: 'peek_wiggle',
            from: {x: 0.88, y: 0.48, z: -0.22},
            to: {x: 0.96, y: 0.58, z: -0.2},
            scale: 1.0,
          },
        ],
        actors: {
          story_popo: {
            actionName: 'AN_Popo_25_glance',
            expressionId: 'curious',
            faceLayerClip: 'FACE_03_cynical_bored',
            handLeft: 'Kepal',
            handRight: 'Netral',
            lookAt: 'story_cupi',
            motionStyle: 'peek_search',
            moveFrom: {x: -0.92, z: 0.25, rotY: 0.42},
            moveTo: {x: -0.78, z: 0.3, rotY: 0.48},
          },
          story_cupi: {
            actionName: 'AN_Mixamo_Shrugging',
            expressionId: 'smirk',
            faceLayerClip: 'FACE_04_nervous_grin',
            handLeft: 'Buka',
            handRight: 'Buka',
            lookAt: 'story_popo',
            motionStyle: 'shy_wiggle',
            clipSpeed: 1.15,
            moveFrom: {x: 0.65, z: 0.14, rotY: -0.4},
            moveTo: {x: 0.72, z: 0.22, rotY: -0.25},
          },
          story_bambang: {
            actionName: 'AN_Mixamo_Walking13',
            expressionId: 'curious',
            faceLayerClip: 'FACE_27_thinking_chin',
            lookAt: 'prop',
            motionStyle: 'walk_bounce',
            clipSpeed: 1.15,
            moveFrom: {x: 1.48, z: -0.32, rotY: -0.45},
            moveTo: {x: 1.05, z: -0.36, rotY: -0.28},
          },
        },
      },
      {
        id: 'mb_3',
        title: 'Detektif Bambang Datang',
        durationSec: 3.6,
        speakerUid: 'story_bambang',
        dialogue: 'Tenang! Detektif Bambang lihat sesuatu berkilau di belakang sofa tuh!',
        mood: 'joy',
        cameraShot: 'angle34',
        cameraRig: {
          fromPos: [1.18, 1.44, 4.35],
          toPos: [0.45, 1.38, 4.12],
          fromTarget: [0.22, 0.98, -0.15],
          toTarget: [0.05, 0.95, -0.05],
          fromFov: 34,
          toFov: 33,
        },
        sfx: 'footstep',
        propCues: [
          {
            propId: 'star',
            mode: 'peek_wiggle',
            from: {x: 0.96, y: 0.58, z: -0.2},
            to: {x: 0.42, y: 0.72, z: -0.25},
            scale: 1.08,
          },
        ],
        actors: {
          story_popo: {
            actionName: 'AN_Popo_12_kicks',
            expressionId: 'grin',
            faceLayerClip: 'FACE_19_cheeks_hopeful',
            lookAt: 'story_bambang',
            motionStyle: 'hop_cheer',
            moveFrom: {x: -0.78, z: 0.3, rotY: 0.48},
            moveTo: {x: -0.95, z: 0.25, rotY: 0.34},
          },
          story_cupi: {
            actionName: 'AN_Popo_stairs_hesitate',
            expressionId: 'shy',
            faceLayerClip: 'FACE_04_nervous_grin',
            lookAt: 'story_bambang',
            motionStyle: 'gasp_recoil',
            moveFrom: {x: 0.72, z: 0.22, rotY: -0.25},
            moveTo: {x: 1.08, z: 0.24, rotY: -0.35},
          },
          story_bambang: {
            actionName: 'AN_Mixamo_PointingGesture',
            expressionId: 'grin',
            faceLayerClip: 'FACE_16_proud_crossed',
            handLeft: 'Buka',
            handRight: 'Tunjuk',
            lookAt: 'story_popo',
            motionStyle: 'walk_bounce',
            clipSpeed: 1.15,
            moveFrom: {x: 1.05, z: -0.36, rotY: -0.28},
            moveTo: {x: 0.0, z: -0.38, rotY: -0.06},
          },
        },
      },
      {
        id: 'mb_4',
        title: 'Aha, Ketemu!',
        durationSec: 3.6,
        speakerUid: 'story_popo',
        dialogue: 'Aha! Ketemu! Bintangnya lompat keluar — pasti Cupi yang sembunyiin ya!',
        mood: 'excited',
        cameraShot: 'full',
        cameraRig: {
          fromPos: [0.05, 1.38, 4.28],
          toPos: [-0.22, 1.3, 3.68],
          fromTarget: [-0.08, 0.95, 0.05],
          toTarget: [-0.15, 0.98, 0.15],
          fromFov: 34,
          toFov: 31,
          shakeAt: 0.34,
          shakeStrength: 0.075,
        },
        sfx: 'sparkle',
        propCues: [
          {
            propId: 'star',
            mode: 'pop_reveal',
            from: {x: 0.42, y: 0.65, z: -0.25},
            to: {x: -0.58, y: 0.92, z: 0.48},
            arcHeight: 1.35,
            triggerAt: 0.12,
            spinSpeed: 8.5,
            scale: 1.18,
          },
        ],
        actors: {
          story_popo: {
            actionName: 'AN_Popo_pickup',
            expressionId: 'laugh',
            faceLayerClip: 'FACE_08_excited_cheer',
            handLeft: 'Buka',
            handRight: 'Genggam',
            lookAt: 'prop',
            motionStyle: 'hop_cheer',
            clipSpeed: 1.25,
            moveFrom: {x: -0.95, z: 0.25, rotY: 0.34},
            moveTo: {x: -0.78, z: 0.34, rotY: 0.36},
          },
          story_cupi: {
            actionName: 'AN_Popo_spin_brake',
            expressionId: 'quiver',
            faceLayerClip: 'FACE_17_facepalm_cringe',
            lookAt: 'story_popo',
            motionStyle: 'gasp_recoil',
            clipSpeed: 1.15,
            moveFrom: {x: 1.08, z: 0.24, rotY: -0.35},
            moveTo: {x: 1.12, z: 0.22, rotY: -0.45},
          },
          story_bambang: {
            actionName: 'EX_laugh',
            expressionId: 'laugh',
            faceLayerClip: 'FACE_07_laugh_belly',
            lookAt: 'story_popo',
            motionStyle: 'hop_cheer',
            moveFrom: {x: 0.0, z: -0.38, rotY: -0.06},
            moveTo: {x: 0.04, z: -0.42, rotY: -0.14},
          },
        },
      },
      {
        id: 'mb_5',
        title: 'Cupi Mengaku Malu-Malu',
        durationSec: 3.6,
        speakerUid: 'story_cupi',
        dialogue: 'Hehe... maaf ya Popo! Aku cuma mau bikin permainan cari harta karun!',
        mood: 'shy',
        cameraShot: 'medium',
        cameraRig: {
          fromPos: [0.35, 1.34, 4.05],
          toPos: [0.68, 1.28, 3.62],
          fromTarget: [0.3, 0.94, 0.14],
          toTarget: [0.58, 0.94, 0.16],
          fromFov: 33,
          toFov: 31,
        },
        sfx: 'giggle',
        propCues: [
          {
            propId: 'star',
            mode: 'orbit_celebrate',
            from: {x: -0.58, y: 1.05, z: 0.48},
            to: {x: -0.68, y: 1.18, z: 0.42},
            spinSpeed: 4.5,
            scale: 1.12,
          },
        ],
        actors: {
          story_popo: {
            actionName: 'AN_Mixamo_Clapping',
            expressionId: 'smile',
            faceLayerClip: 'FACE_22_innocent_smile',
            lookAt: 'story_cupi',
            motionStyle: 'idle_talk',
            moveFrom: {x: -0.78, z: 0.34, rotY: 0.36},
            moveTo: {x: -0.82, z: 0.28, rotY: 0.38},
          },
          story_cupi: {
            actionName: 'AN_Popo_12_kicks',
            expressionId: 'smile',
            faceLayerClip: 'FACE_14_shy_apology',
            handLeft: 'Netral',
            handRight: 'Buka',
            lookAt: 'story_popo',
            motionStyle: 'shy_wiggle',
            moveFrom: {x: 1.12, z: 0.22, rotY: -0.45},
            moveTo: {x: 0.85, z: 0.26, rotY: -0.38},
          },
          story_bambang: {
            actionName: 'AN_Popo_46_soften',
            expressionId: 'smile',
            faceLayerClip: 'FACE_22_innocent_smile',
            lookAt: 'story_cupi',
            motionStyle: 'idle_talk',
            moveFrom: {x: 0.04, z: -0.42, rotY: -0.14},
            moveTo: {x: 0.02, z: -0.38, rotY: 0.15},
          },
        },
      },
      {
        id: 'mb_6',
        title: 'Ayo Rayakan!',
        durationSec: 3.2,
        speakerUid: 'story_popo',
        dialogue: 'Wah, seru banget idenya! Ayo kita rayakan dengan tarian kemenangan!',
        mood: 'excited',
        cameraShot: 'full',
        cameraRig: {
          fromPos: [0.0, 1.36, 4.18],
          toPos: [0.0, 1.44, 4.65],
          fromTarget: [0.0, 0.96, 0.1],
          toTarget: [0.0, 0.98, 0.0],
          fromFov: 33,
          toFov: 35,
          shakeAt: 0.45,
          shakeStrength: 0.055,
        },
        sfx: 'boing',
        propCues: [
          {
            propId: 'star',
            mode: 'orbit_celebrate',
            from: {x: -0.68, y: 1.2, z: 0.42},
            to: {x: 0.0, y: 1.85, z: 0.15},
            spinSpeed: 6.5,
            scale: 1.25,
          },
        ],
        actors: {
          story_popo: {
            actionName: 'AN_Popo_spin_star',
            expressionId: 'laugh',
            faceLayerClip: 'FACE_08_excited_cheer',
            handLeft: 'Buka',
            handRight: 'Buka',
            lookAt: 'camera',
            motionStyle: 'spin_joy',
            clipSpeed: 1.2,
            moveFrom: {x: -0.82, z: 0.28, rotY: 0.38},
            moveTo: {x: -1.0, z: 0.22, rotY: 0.12},
          },
          story_cupi: {
            actionName: 'AN_Mixamo_Cheering2',
            expressionId: 'laugh',
            faceLayerClip: 'FACE_08_excited_cheer',
            lookAt: 'camera',
            motionStyle: 'hop_cheer',
            clipSpeed: 1.2,
            moveFrom: {x: 0.85, z: 0.26, rotY: -0.38},
            moveTo: {x: 1.0, z: 0.22, rotY: -0.12},
          },
          story_bambang: {
            actionName: 'AN_Popo_leap',
            expressionId: 'laugh',
            faceLayerClip: 'FACE_07_laugh_belly',
            lookAt: 'camera',
            motionStyle: 'hop_cheer',
            clipSpeed: 1.15,
            moveFrom: {x: 0.02, z: -0.38, rotY: 0.15},
            moveTo: {x: 0.0, z: -0.22, rotY: 0.0},
          },
        },
      },
      {
        id: 'mb_7',
        title: 'Tarian Kemenangan!',
        durationSec: 4.0,
        speakerUid: 'story_bambang',
        dialogue: 'Horeee! Petualangan ruang tamu hari ini paling seru!',
        mood: 'laugh',
        cameraShot: 'far',
        cameraRig: {
          fromPos: [-0.35, 1.46, 4.75],
          toPos: [0.35, 1.54, 5.1],
          fromTarget: [0.0, 0.98, 0.0],
          toTarget: [0.0, 1.02, 0.0],
          fromFov: 35,
          toFov: 37,
        },
        sfx: 'cheer',
        propCues: [
          {
            propId: 'star',
            mode: 'orbit_celebrate',
            from: {x: 0.0, y: 1.85, z: 0.15},
            to: {x: 0.0, y: 1.95, z: 0.15},
            spinSpeed: 7.0,
            scale: 1.28,
          },
        ],
        actors: {
          story_popo: {
            actionName: 'AN_Mixamo_ChickenDance',
            expressionId: 'laugh',
            faceLayerClip: 'FACE_07_laugh_belly',
            lookAt: 'camera',
            motionStyle: 'dance_groove',
            clipSpeed: 1.15,
            moveFrom: {x: -1.0, z: 0.22, rotY: 0.12},
            moveTo: {x: -1.0, z: 0.22, rotY: 0.04},
          },
          story_cupi: {
            actionName: 'AN_Mixamo_MacarenaDance',
            expressionId: 'laugh',
            faceLayerClip: 'FACE_08_excited_cheer',
            lookAt: 'camera',
            motionStyle: 'dance_groove',
            clipSpeed: 1.15,
            moveFrom: {x: 1.0, z: 0.22, rotY: -0.12},
            moveTo: {x: 1.0, z: 0.22, rotY: -0.04},
          },
          story_bambang: {
            actionName: 'AN_Mixamo_YmcaDance',
            expressionId: 'laugh',
            faceLayerClip: 'FACE_07_laugh_belly',
            lookAt: 'camera',
            motionStyle: 'dance_groove',
            clipSpeed: 1.15,
            moveFrom: {x: 0.0, z: -0.22, rotY: 0.0},
            moveTo: {x: 0.0, z: -0.22, rotY: 0.0},
          },
        },
      },
    ],
  }),

  // =========================================================================
  // EPISODE 2: Main Bola & Janji Es Krim (Playground Action + Real Ball Physics!)
  // =========================================================================
  buildTimedEpisode({
    id: 'bola_es_krim',
    title: 'Main Bola & Janji Es Krim',
    subtitle: 'Popo & Taytay · Tendangan bola 3D, kejar-kejaran & ekspresi Bluey',
    roomPlateId: 'playground_sunny',
    cameraMode: 'full3d',
    props: ['ball'],
    cast: [
      {
        uid: 'ep2_popo',
        characterId: 'popo',
        roleLabel: 'Popo',
        voicePitch: 1.48,
        voiceRate: 1.06,
        initialX: -1.05,
        initialZ: 0.25,
        initialRotY: 0.35,
      },
      {
        uid: 'ep2_taytay',
        characterId: 'pobi',
        roleLabel: 'Taytay',
        voicePitch: 1.32,
        voiceRate: 1.02,
        initialX: 0.95,
        initialZ: 0.25,
        initialRotY: -0.35,
      },
    ],
    beats: [
      {
        id: 'be_1',
        title: 'Ayo Main Bola!',
        durationSec: 3.4,
        speakerUid: 'ep2_popo',
        dialogue: 'Halo Taytay! Hari ini cerah banget, ayo kita main kejar bola di taman!',
        mood: 'joy',
        cameraShot: 'far',
        cameraRig: {
          fromPos: [-0.25, 1.45, 4.75],
          toPos: [0.05, 1.36, 4.35],
          fromTarget: [0.0, 0.92, 0.15],
          toTarget: [0.0, 0.92, 0.2],
          fromFov: 36,
          toFov: 34,
        },
        sfx: 'pop',
        propCues: [
          {
            propId: 'ball',
            mode: 'roll',
            from: {x: -0.55, y: 0.26, z: 0.52},
            to: {x: 0.42, y: 0.26, z: 0.46},
            spinSpeed: 4.0,
            scale: 0.72,
          },
        ],
        actors: {
          ep2_popo: {
            actionName: 'AN_Mixamo_Cheering2',
            expressionId: 'grin',
            faceLayerClip: 'FACE_20_wave_hello',
            handLeft: 'Buka',
            handRight: 'Buka',
            lookAt: 'ep2_taytay',
            motionStyle: 'hop_cheer',
            clipSpeed: 1.2,
            moveFrom: {x: -1.25, z: 0.28, rotY: 0.42},
            moveTo: {x: -0.95, z: 0.24, rotY: 0.36},
          },
          ep2_taytay: {
            actionName: 'AN_Popo_12_kicks',
            expressionId: 'smile',
            faceLayerClip: 'FACE_08_excited_cheer',
            lookAt: 'prop',
            motionStyle: 'hop_cheer',
            clipSpeed: 1.15,
            moveFrom: {x: 1.1, z: 0.26, rotY: -0.4},
            moveTo: {x: 0.85, z: 0.24, rotY: -0.35},
          },
        },
      },
      {
        id: 'be_2',
        title: 'Tendangan Super Taytay!',
        durationSec: 3.4,
        speakerUid: 'ep2_taytay',
        dialogue: 'Siap! Tangkap tendangan superku ini, Popo... wuuuush!',
        mood: 'excited',
        cameraShot: 'angle34',
        cameraRig: {
          fromPos: [0.65, 1.32, 4.12],
          toPos: [-0.55, 1.48, 4.55],
          fromTarget: [0.4, 0.92, 0.22],
          toTarget: [-0.45, 1.15, 0.1],
          fromFov: 33,
          toFov: 36,
          shakeAt: 0.32,
          shakeStrength: 0.11,
        },
        sfx: 'boing',
        propCues: [
          {
            propId: 'ball',
            mode: 'kick_arc_bounce',
            from: {x: 0.42, y: 0.26, z: 0.46},
            to: {x: -2.15, y: 0.26, z: -0.45},
            arcHeight: 2.35,
            triggerAt: 0.28,
            spinSpeed: 14.0,
            scale: 0.72,
          },
        ],
        actors: {
          ep2_popo: {
            actionName: 'AN_Popo_leap',
            expressionId: 'grin',
            faceLayerClip: 'FACE_08_excited_cheer',
            lookAt: 'prop',
            motionStyle: 'gasp_recoil',
            clipSpeed: 1.25,
            moveFrom: {x: -0.95, z: 0.24, rotY: 0.36},
            moveTo: {x: -1.18, z: 0.18, rotY: 0.25},
          },
          ep2_taytay: {
            actionName: 'AN_Popo_kick_pivot',
            expressionId: 'laugh',
            faceLayerClip: 'FACE_08_excited_cheer',
            lookAt: 'prop',
            motionStyle: 'kick_super',
            clipSpeed: 1.3,
            moveFrom: {x: 0.85, z: 0.24, rotY: -0.35},
            moveTo: {x: 0.45, z: 0.3, rotY: -0.58},
          },
        },
      },
      {
        id: 'be_3',
        title: 'Waduh Bolanya Kabur!',
        durationSec: 3.4,
        speakerUid: 'ep2_taytay',
        dialogue: 'Waduh! Bolanya melompat jauh sekali sampai ke dekat semak!',
        mood: 'surprised',
        cameraShot: 'medium',
        cameraRig: {
          fromPos: [-0.35, 1.42, 4.55],
          toPos: [-0.85, 1.34, 4.3],
          fromTarget: [-0.35, 0.95, 0.05],
          toTarget: [-0.75, 0.92, -0.05],
          fromFov: 35,
          toFov: 34,
        },
        sfx: 'gasp',
        propCues: [
          {
            propId: 'ball',
            mode: 'kick_arc_bounce',
            from: {x: -1.75, y: 0.26, z: -0.35},
            to: {x: -2.45, y: 0.26, z: -0.78},
            arcHeight: 1.15,
            triggerAt: 0.02,
            spinSpeed: 10.0,
            scale: 0.72,
          },
        ],
        actors: {
          ep2_popo: {
            actionName: 'AN_Mixamo_FastRun',
            expressionId: 'laugh',
            faceLayerClip: 'FACE_05_panicked_shock',
            lookAt: 'prop',
            motionStyle: 'sprint_chase',
            clipSpeed: 1.35,
            moveFrom: {x: -0.95, z: 0.18, rotY: -1.15},
            moveTo: {x: -1.95, z: -0.45, rotY: -1.2},
          },
          ep2_taytay: {
            actionName: 'AN_Mixamo_Shrugging',
            expressionId: 'quiver',
            faceLayerClip: 'FACE_05_panicked_shock',
            lookAt: 'ep2_popo',
            motionStyle: 'gasp_recoil',
            clipSpeed: 1.15,
            moveFrom: {x: 0.45, z: 0.3, rotY: -0.58},
            moveTo: {x: 0.72, z: 0.25, rotY: -0.62},
          },
        },
      },
      {
        id: 'be_4',
        title: 'Popo Lari Balik Bawa Bola!',
        durationSec: 3.4,
        speakerUid: 'ep2_popo',
        dialogue: 'Hahaha nggak apa-apa! Tendanganmu kencang banget, aku sampai ikut ngebut!',
        mood: 'laugh',
        cameraShot: 'medium',
        cameraRig: {
          fromPos: [-0.65, 1.38, 4.35],
          toPos: [0.0, 1.34, 4.15],
          fromTarget: [-0.55, 0.94, 0.05],
          toTarget: [-0.08, 0.94, 0.18],
          fromFov: 34,
          toFov: 33,
        },
        sfx: 'giggle',
        propCues: [
          {
            propId: 'ball',
            mode: 'kick_arc_bounce',
            from: {x: -1.85, y: 0.26, z: -0.52},
            to: {x: -0.25, y: 0.26, z: 0.52},
            arcHeight: 1.2,
            triggerAt: 0.05,
            spinSpeed: 8.0,
            scale: 0.72,
          },
        ],
        actors: {
          ep2_popo: {
            actionName: 'AN_Popo_run_chase',
            expressionId: 'laugh',
            faceLayerClip: 'FACE_07_laugh_belly',
            lookAt: 'ep2_taytay',
            motionStyle: 'walk_bounce',
            clipSpeed: 1.25,
            moveFrom: {x: -1.85, z: -0.4, rotY: 0.95},
            moveTo: {x: -0.78, z: 0.26, rotY: 0.42},
          },
          ep2_taytay: {
            actionName: 'EX_laugh',
            expressionId: 'laugh',
            faceLayerClip: 'FACE_07_laugh_belly',
            lookAt: 'ep2_popo',
            motionStyle: 'hop_cheer',
            moveFrom: {x: 0.72, z: 0.25, rotY: -0.62},
            moveTo: {x: 0.78, z: 0.25, rotY: -0.4},
          },
        },
      },
      {
        id: 'be_5',
        title: 'Muka Memelas Minta Es Krim',
        durationSec: 4.0,
        speakerUid: 'ep2_taytay',
        dialogue: 'Hehe... habis main bola gini kita mampir ke Kedai Es Krim ya? Boleh ya, Popo?',
        mood: 'shy',
        cameraShot: 'closeup',
        cameraRig: {
          fromPos: [0.25, 1.32, 3.95],
          toPos: [0.58, 1.22, 3.25],
          fromTarget: [0.35, 0.94, 0.22],
          toTarget: [0.68, 0.96, 0.24],
          fromFov: 33,
          toFov: 29,
        },
        sfx: 'sparkle',
        propCues: [
          {
            propId: 'ball',
            mode: 'roll',
            from: {x: -0.25, y: 0.26, z: 0.52},
            to: {x: -0.1, y: 0.26, z: 0.58},
            spinSpeed: 2.0,
            scale: 0.72,
          },
        ],
        actors: {
          ep2_popo: {
            actionName: 'AN_Mixamo_Clapping',
            expressionId: 'smile',
            faceLayerClip: 'FACE_22_innocent_smile',
            lookAt: 'ep2_taytay',
            motionStyle: 'idle_talk',
            moveFrom: {x: -0.78, z: 0.26, rotY: 0.42},
            moveTo: {x: -0.72, z: 0.28, rotY: 0.45},
          },
          ep2_taytay: {
            actionName: 'BLUEY_01_please_face',
            expressionId: 'smile',
            faceLayerClip: 'FACE_01_please_face',
            lookAt: 'ep2_popo',
            motionStyle: 'shy_wiggle',
            moveFrom: {x: 0.78, z: 0.25, rotY: -0.4},
            moveTo: {x: 0.68, z: 0.28, rotY: -0.45},
          },
        },
      },
      {
        id: 'be_6',
        title: 'Lomba ke Kedai Es Krim!',
        durationSec: 3.4,
        speakerUid: 'ep2_popo',
        dialogue: 'Setuju! Siapa paling cepat sampai kedai es krim dapat topping ekstra!',
        mood: 'excited',
        cameraShot: 'far',
        cameraRig: {
          fromPos: [0.15, 1.38, 4.35],
          toPos: [0.85, 1.48, 4.95],
          fromTarget: [0.1, 0.95, 0.2],
          toTarget: [0.75, 0.95, 0.15],
          fromFov: 34,
          toFov: 36,
        },
        sfx: 'cheer',
        propCues: [
          {
            propId: 'ball',
            mode: 'kick_arc_bounce',
            from: {x: -0.1, y: 0.26, z: 0.58},
            to: {x: 1.85, y: 0.26, z: 0.32},
            arcHeight: 1.3,
            triggerAt: 0.18,
            spinSpeed: 10.0,
            scale: 0.72,
          },
        ],
        actors: {
          ep2_popo: {
            actionName: 'AN_Mixamo_FastRun',
            expressionId: 'laugh',
            faceLayerClip: 'FACE_08_excited_cheer',
            lookAt: 'right',
            motionStyle: 'sprint_chase',
            clipSpeed: 1.35,
            moveFrom: {x: -0.72, z: 0.28, rotY: 1.1},
            moveTo: {x: 1.35, z: 0.22, rotY: 1.25},
          },
          ep2_taytay: {
            actionName: 'AN_Popo_run_chase',
            expressionId: 'laugh',
            faceLayerClip: 'FACE_08_excited_cheer',
            lookAt: 'right',
            motionStyle: 'sprint_chase',
            clipSpeed: 1.35,
            moveFrom: {x: 0.68, z: 0.28, rotY: 1.15},
            moveTo: {x: 2.15, z: 0.12, rotY: 1.25},
          },
        },
      },
    ],
  }),

  // =========================================================================
  // EPISODE 3: Tarian Kejutan Naoki! (Naoki + Popo Energetic Dance Showcase)
  // =========================================================================
  buildTimedEpisode({
    id: 'tarian_naoki',
    title: 'Tarian Kejutan Naoki!',
    subtitle: 'Naoki & Popo · Pamer Dance 192f + Mixamo + Meshy AI',
    roomPlateId: 'naoki_bedroom',
    cameraMode: 'full3d',
    props: [],
    cast: [
      {
        uid: 'ep3_naoki',
        characterId: 'naoki',
        roleLabel: 'Naoki',
        voicePitch: 1.52,
        voiceRate: 1.06,
        initialX: -0.65,
        initialZ: 0.2,
        initialRotY: 0.25,
      },
      {
        uid: 'ep3_popo',
        characterId: 'popo',
        roleLabel: 'Popo',
        voicePitch: 1.44,
        voiceRate: 1.03,
        initialX: 0.72,
        initialZ: 0.2,
        initialRotY: -0.32,
      },
    ],
    beats: [
      {
        id: 'tn_1',
        title: 'Naoki Punya Kejutan',
        durationSec: 3.4,
        speakerUid: 'ep3_naoki',
        dialogue: 'Halo Popo! Aku baru belajar gerakan tari baru yang keren, mau lihat tidak?',
        mood: 'joy',
        cameraShot: 'full',
        cameraRig: {
          fromPos: [-0.25, 1.35, 4.35],
          toPos: [0.0, 1.32, 4.05],
          fromTarget: [0.0, 0.88, 0.15],
          toTarget: [0.0, 0.88, 0.18],
          fromFov: 35,
          toFov: 34,
        },
        sfx: 'pop',
        actors: {
          ep3_naoki: {
            actionName: 'MESHY_Happy_Sway_Standing',
            expressionId: 'smile',
            lookAt: 'ep3_popo',
            motionStyle: 'dance_groove',
            moveFrom: {x: -0.78, z: 0.18, rotY: 0.28},
            moveTo: {x: -0.55, z: 0.2, rotY: 0.3},
          },
          ep3_popo: {
            actionName: 'AN_Popo_12_kicks',
            expressionId: 'grin',
            faceLayerClip: 'FACE_19_cheeks_hopeful',
            lookAt: 'ep3_naoki',
            motionStyle: 'hop_cheer',
            moveFrom: {x: 0.78, z: 0.18, rotY: -0.32},
            moveTo: {x: 0.68, z: 0.2, rotY: -0.36},
          },
        },
      },
      {
        id: 'tn_2',
        title: 'Dance Expressive 192f!',
        durationSec: 4.2,
        speakerUid: 'ep3_naoki',
        dialogue: 'Perhatikan ya! Satu, dua, putar cepat, lalu lompat ceria!',
        mood: 'excited',
        cameraShot: 'far',
        cameraRig: {
          fromPos: [-0.55, 1.35, 4.15],
          toPos: [0.42, 1.44, 4.45],
          fromTarget: [-0.25, 0.92, 0.2],
          toTarget: [-0.15, 0.94, 0.2],
          fromFov: 34,
          toFov: 35,
          shakeAt: 0.55,
          shakeStrength: 0.05,
        },
        sfx: 'sparkle',
        actors: {
          ep3_naoki: {
            actionName: 'AN_Naoki_Expressive_192f',
            expressionId: 'laugh',
            lookAt: 'camera',
            motionStyle: 'spin_joy',
            clipSpeed: 1.15,
            moveFrom: {x: -0.55, z: 0.2, rotY: 0.28},
            moveTo: {x: -0.25, z: 0.26, rotY: 0.04},
          },
          ep3_popo: {
            actionName: 'AN_Popo_leap',
            expressionId: 'grin',
            faceLayerClip: 'FACE_33_starstruck_awe',
            lookAt: 'ep3_naoki',
            motionStyle: 'hop_cheer',
            moveFrom: {x: 0.68, z: 0.2, rotY: -0.36},
            moveTo: {x: 0.92, z: 0.2, rotY: -0.44},
          },
        },
      },
      {
        id: 'tn_3',
        title: 'Popo Terpukau!',
        durationSec: 3.4,
        speakerUid: 'ep3_popo',
        dialogue: 'Waaah keren banget, Naoki! Gerakanmu lincah sekali seperti bintang panggung!',
        mood: 'excited',
        cameraShot: 'medium',
        cameraRig: {
          fromPos: [0.25, 1.32, 3.95],
          toPos: [0.55, 1.28, 3.55],
          fromTarget: [0.22, 0.9, 0.2],
          toTarget: [0.35, 0.92, 0.2],
          fromFov: 33,
          toFov: 31,
        },
        sfx: 'boing',
        actors: {
          ep3_naoki: {
            actionName: 'MESHY_Cheer_with_Both_Hands_Up',
            expressionId: 'laugh',
            lookAt: 'ep3_popo',
            motionStyle: 'hop_cheer',
            moveFrom: {x: -0.25, z: 0.26, rotY: 0.04},
            moveTo: {x: -0.48, z: 0.22, rotY: 0.28},
          },
          ep3_popo: {
            actionName: 'AN_Mixamo_Clapping',
            expressionId: 'laugh',
            faceLayerClip: 'FACE_08_excited_cheer',
            lookAt: 'ep3_naoki',
            motionStyle: 'hop_cheer',
            clipSpeed: 1.25,
            moveFrom: {x: 0.92, z: 0.2, rotY: -0.44},
            moveTo: {x: 0.72, z: 0.24, rotY: -0.36},
          },
        },
      },
      {
        id: 'tn_4',
        title: 'Ayo Menari Bareng!',
        durationSec: 3.6,
        speakerUid: 'ep3_naoki',
        dialogue: 'Ayo ikut menari bareng, Popo! Gampang kok, tinggal ikuti iramanya!',
        mood: 'joy',
        cameraShot: 'angle34',
        cameraRig: {
          fromPos: [-0.65, 1.36, 4.18],
          toPos: [0.0, 1.38, 4.35],
          fromTarget: [0.0, 0.92, 0.2],
          toTarget: [0.0, 0.92, 0.2],
          fromFov: 34,
          toFov: 35,
        },
        sfx: 'giggle',
        actors: {
          ep3_naoki: {
            actionName: 'AN_Mixamo_Cheering2',
            expressionId: 'smile',
            lookAt: 'ep3_popo',
            motionStyle: 'dance_groove',
            clipSpeed: 1.15,
            moveFrom: {x: -0.48, z: 0.22, rotY: 0.28},
            moveTo: {x: -0.62, z: 0.22, rotY: 0.14},
          },
          ep3_popo: {
            actionName: 'AN_Mixamo_MacarenaDance',
            expressionId: 'laugh',
            faceLayerClip: 'FACE_07_laugh_belly',
            lookAt: 'camera',
            motionStyle: 'dance_groove',
            clipSpeed: 1.2,
            moveFrom: {x: 0.72, z: 0.24, rotY: -0.36},
            moveTo: {x: 0.62, z: 0.22, rotY: -0.14},
          },
        },
      },
      {
        id: 'tn_5',
        title: 'Duo Penari Kota Halo!',
        durationSec: 4.2,
        speakerUid: 'ep3_popo',
        dialogue: 'Asyik! Duo penari paling kompak di seluruh Kota Halo!',
        mood: 'laugh',
        cameraShot: 'far',
        cameraRig: {
          fromPos: [0.25, 1.38, 4.35],
          toPos: [-0.25, 1.48, 4.85],
          fromTarget: [0.0, 0.92, 0.2],
          toTarget: [0.0, 0.96, 0.15],
          fromFov: 35,
          toFov: 37,
        },
        sfx: 'cheer',
        actors: {
          ep3_naoki: {
            actionName: 'AN_Mixamo_ChickenDance',
            expressionId: 'laugh',
            lookAt: 'camera',
            motionStyle: 'dance_groove',
            clipSpeed: 1.2,
            moveFrom: {x: -0.62, z: 0.22, rotY: 0.14},
            moveTo: {x: -0.62, z: 0.22, rotY: 0.04},
          },
          ep3_popo: {
            actionName: 'AN_Mixamo_HipHopDancing10',
            expressionId: 'laugh',
            faceLayerClip: 'FACE_08_excited_cheer',
            lookAt: 'camera',
            motionStyle: 'dance_groove',
            clipSpeed: 1.2,
            moveFrom: {x: 0.62, z: 0.22, rotY: -0.14},
            moveTo: {x: 0.62, z: 0.22, rotY: -0.04},
          },
        },
      },
    ],
  }),
];

function evaluatePropCue(
  cue: StoryPropCue,
  beatLocalTime: number,
  beatDurationSec: number,
): StoryPropFrameState {
  const baseScale = cue.scale ?? 1.0;
  const triggerAt = clampNumber(cue.triggerAt ?? 0, 0, 0.9);
  const rawProgress = clampNumber(beatLocalTime / Math.max(0.1, beatDurationSec), 0, 1);
  const activeT =
    rawProgress <= triggerAt
      ? 0
      : clampNumber((rawProgress - triggerAt) / Math.max(1e-4, 1 - triggerAt), 0, 1);
  const spinSpeed = cue.spinSpeed ?? 5.0;

  let x = cue.from.x;
  let y = cue.from.y;
  let z = cue.from.z;
  let rotX = 0;
  let rotY = 0;
  let rotZ = 0;
  let squashX = 1;
  let squashY = 1;
  let squashZ = 1;

  if (cue.mode === 'roll') {
    const u = easeInOutCubic(activeT);
    x = lerp(cue.from.x, cue.to.x, u);
    y = lerp(cue.from.y, cue.to.y, u) + Math.abs(Math.sin(beatLocalTime * 5.2)) * 0.035;
    z = lerp(cue.from.z, cue.to.z, u);
    rotZ = -(x - cue.from.x) * 2.8;
    rotX = (z - cue.from.z) * 2.4;
  } else if (cue.mode === 'kick_arc_bounce') {
    const arcH = cue.arcHeight ?? 1.8;
    if (activeT <= 0.001) {
      // Anticipation pulse right before the foot hits!
      const preWiggle = Math.sin(beatLocalTime * 14) * 0.025;
      squashY = 1 - Math.abs(preWiggle);
      squashX = 1 + Math.abs(preWiggle);
      squashZ = 1 + Math.abs(preWiggle);
    } else if (activeT < 0.62) {
      // Main high flying parabola
      const u = activeT / 0.62;
      x = lerp(cue.from.x, cue.to.x, u * 0.72);
      z = lerp(cue.from.z, cue.to.z, u * 0.72);
      const parabola = 4 * u * (1 - u);
      y = lerp(cue.from.y, cue.to.y, u) + parabola * arcH;
      // Launch stretch!
      const stretch = Math.exp(-u * 6.5) * 0.24 + (parabola > 0.7 ? 0.06 : 0);
      squashY = 1 + stretch;
      squashX = 1 - stretch * 0.45;
      squashZ = 1 - stretch * 0.45;
      rotZ = -u * spinSpeed;
      rotX = u * spinSpeed * 0.65;
    } else if (activeT < 0.86) {
      // First ground impact squash + secondary bounce!
      const u = (activeT - 0.62) / 0.24;
      x = lerp(cue.from.x, cue.to.x, 0.72 + u * 0.22);
      z = lerp(cue.from.z, cue.to.z, 0.72 + u * 0.22);
      const bounce = 4 * u * (1 - u);
      y = cue.to.y + bounce * (arcH * 0.34);
      const impact = Math.exp(-u * 12) * 0.32;
      squashY = 1 - impact;
      squashX = 1 + impact * 0.65;
      squashZ = 1 + impact * 0.65;
      rotZ = -(1 + u * 0.55) * spinSpeed;
      rotX = (1 + u * 0.45) * spinSpeed * 0.65;
    } else {
      // Final little hop settle
      const u = (activeT - 0.86) / 0.14;
      x = lerp(cue.from.x, cue.to.x, 0.94 + u * 0.06);
      z = lerp(cue.from.z, cue.to.z, 0.94 + u * 0.06);
      y = cue.to.y + 4 * u * (1 - u) * (arcH * 0.1);
      const settle = Math.exp(-u * 10) * 0.14;
      squashY = 1 - settle;
      squashX = 1 + settle * 0.5;
      squashZ = 1 + settle * 0.5;
      rotZ = -(1.55 + u * 0.2) * spinSpeed;
    }
  } else if (cue.mode === 'pop_reveal') {
    const arcH = cue.arcHeight ?? 1.2;
    const u = easeOutBack(activeT);
    const clampedU = clampNumber(activeT, 0, 1);
    x = lerp(cue.from.x, cue.to.x, clampedU);
    z = lerp(cue.from.z, cue.to.z, clampedU);
    const parabola = 4 * clampedU * (1 - clampedU);
    y =
      lerp(cue.from.y, cue.to.y, clampedU) +
      parabola * arcH +
      Math.sin(beatLocalTime * 6.5) * 0.06;
    rotY = beatLocalTime * spinSpeed;
    rotZ = Math.sin(beatLocalTime * 8) * 0.18;
    const pop = clampNumber(0.55 + u * 0.45, 0.55, 1.22);
    squashX = pop;
    squashY = pop;
    squashZ = pop;
  } else if (cue.mode === 'orbit_celebrate') {
    const u = easeInOutCubic(activeT);
    const angle = beatLocalTime * 3.1;
    x = lerp(cue.from.x, cue.to.x, u) + Math.cos(angle) * 0.28;
    y = lerp(cue.from.y, cue.to.y, u) + Math.sin(beatLocalTime * 5.8) * 0.14;
    z = lerp(cue.from.z, cue.to.z, u) + Math.sin(angle) * 0.18;
    rotY = beatLocalTime * spinSpeed;
    rotZ = Math.sin(beatLocalTime * 6.5) * 0.22;
    const pulse = 1 + Math.sin(beatLocalTime * 9.0) * 0.08;
    squashX = pulse;
    squashY = pulse;
    squashZ = pulse;
  } else if (cue.mode === 'peek_wiggle') {
    const u = easeInOutCubic(activeT);
    x = lerp(cue.from.x, cue.to.x, u) + Math.sin(beatLocalTime * 4.5) * 0.05;
    y = lerp(cue.from.y, cue.to.y, u) + Math.abs(Math.sin(beatLocalTime * 3.8)) * 0.09;
    z = lerp(cue.from.z, cue.to.z, u);
    rotY = beatLocalTime * 2.4;
    rotZ = Math.sin(beatLocalTime * 6.0) * 0.24;
  }

  return {
    propId: cue.propId,
    visible: cue.visible ?? true,
    x,
    y,
    z,
    rotX,
    rotY,
    rotZ,
    scaleX: baseScale * squashX,
    scaleY: baseScale * squashY,
    scaleZ: baseScale * squashZ,
  };
}

function evaluateCameraRig(
  rig: StoryCameraCue | undefined,
  beatLocalTime: number,
  beatDurationSec: number,
): StoryCameraFrameState | null {
  if (!rig) return null;
  const rawT = clampNumber(beatLocalTime / Math.max(0.1, beatDurationSec), 0, 1);
  const u = easeInOutCubic(rawT);

  // Subtle living handheld/cinema breathing so no frame ever feels like a static screenshot
  const breathX = Math.sin(beatLocalTime * 1.45) * 0.045;
  const breathY = Math.sin(beatLocalTime * 2.15) * 0.025;

  let shakeX = 0;
  let shakeY = 0;
  let rollRad = Math.sin(beatLocalTime * 1.1) * 0.008;
  if (typeof rig.shakeAt === 'number' && rawT >= rig.shakeAt) {
    const dtShake = rawT - rig.shakeAt;
    const decay = Math.exp(-dtShake * 18);
    const amp = (rig.shakeStrength ?? 0.08) * decay;
    shakeX = Math.sin(dtShake * 170) * amp;
    shakeY = Math.cos(dtShake * 210) * amp * 0.85;
    rollRad += Math.sin(dtShake * 150) * amp * 0.45;
  }

  return {
    position: [
      lerp(rig.fromPos[0], rig.toPos[0], u) + breathX + shakeX,
      lerp(rig.fromPos[1], rig.toPos[1], u) + breathY + shakeY,
      lerp(rig.fromPos[2], rig.toPos[2], u),
    ],
    target: [
      lerp(rig.fromTarget[0], rig.toTarget[0], u) + shakeX * 0.4,
      lerp(rig.fromTarget[1], rig.toTarget[1], u) + shakeY * 0.4,
      lerp(rig.fromTarget[2], rig.toTarget[2], u),
    ],
    fovDeg: lerp(rig.fromFov ?? 35, rig.toFov ?? 34, u),
    rollRad,
  };
}

function evaluateProceduralBodyMotion(
  style: StoryMotionStyle,
  beatLocalTime: number,
  beatProgress: number,
  isSpeaking: boolean,
  speechEnergy: number,
  moveDist: number,
): {
  y: number;
  bodyPitchRad: number;
  bodyRollRad: number;
  extraYawRad: number;
  squashX: number;
  squashY: number;
  squashZ: number;
} {
  let y = 0;
  let bodyPitchRad = 0;
  let bodyRollRad = 0;
  let extraYawRad = 0;
  let squashY = 1.0;

  // Continuous living breathing + speaking rhythm even during calm moments
  const breath = Math.sin(beatLocalTime * 3.6) * 0.018;
  squashY += breath;

  if (style === 'walk_bounce') {
    const stepPhase = beatLocalTime * 8.6;
    const hop = Math.abs(Math.sin(stepPhase));
    y = hop * (moveDist > 0.15 ? 0.13 : 0.07);
    bodyRollRad = Math.sin(stepPhase) * 0.075;
    bodyPitchRad = 0.07 + hop * 0.04;
    squashY = 1 + (hop - 0.35) * 0.09;
  } else if (style === 'sprint_chase') {
    const stride = beatLocalTime * 13.5;
    const hop = Math.abs(Math.sin(stride));
    y = hop * 0.2;
    bodyPitchRad = 0.18 + hop * 0.05;
    bodyRollRad = Math.sin(stride) * 0.11;
    squashY = 1 + (hop - 0.35) * 0.14;
  } else if (style === 'kick_super') {
    if (beatProgress < 0.28) {
      // Anticipation wind-up: lean back & compress!
      const u = beatProgress / 0.28;
      bodyPitchRad = -0.18 * u;
      bodyRollRad = 0.1 * u;
      squashY = 1 - 0.11 * u;
    } else if (beatProgress < 0.44) {
      // Explosive strike lunge & vertical stretch!
      const u = (beatProgress - 0.28) / 0.16;
      const snap = Math.sin(u * Math.PI);
      y = snap * 0.18;
      bodyPitchRad = lerp(-0.18, 0.24, u);
      bodyRollRad = -0.14 * snap;
      squashY = 1 + 0.14 * snap;
    } else {
      // Proud follow-through settle bounce
      const u = (beatProgress - 0.44) / 0.56;
      const damp = Math.exp(-u * 4.5);
      y = Math.abs(Math.sin(u * Math.PI * 2.5)) * 0.07 * damp;
      bodyPitchRad = 0.12 * damp;
      squashY = 1 - Math.sin(u * Math.PI * 3) * 0.06 * damp;
    }
  } else if (style === 'hop_cheer') {
    const cycle = (beatLocalTime * 2.1) % 1;
    if (cycle < 0.2) {
      // Anticipation squash
      const u = Math.sin((cycle / 0.2) * Math.PI);
      squashY = 1 - 0.11 * u;
    } else if (cycle < 0.72) {
      // Joyous mid-air jump arc
      const u = (cycle - 0.2) / 0.52;
      const arc = 4 * u * (1 - u);
      y = arc * 0.24;
      squashY = 1 + arc * 0.12;
      bodyRollRad = Math.sin(beatLocalTime * 5.2) * 0.08;
    } else {
      // Landing cushion squash
      const u = (cycle - 0.72) / 0.28;
      squashY = 1 - Math.sin(u * Math.PI) * 0.1;
    }
  } else if (style === 'gasp_recoil') {
    const shockT = clampNumber(beatLocalTime / 0.55, 0, 1);
    const pop = Math.sin(shockT * Math.PI);
    y = pop * 0.22;
    bodyPitchRad = -0.16 * pop - Math.exp(-beatLocalTime * 2.5) * 0.08;
    bodyRollRad = Math.sin(beatLocalTime * 15) * 0.06 * Math.exp(-beatLocalTime * 2.8);
    squashY = 1 + pop * 0.14 - Math.exp(-Math.max(0, beatLocalTime - 0.48) * 10) * 0.08;
  } else if (style === 'spin_joy') {
    const spinT = smoothstep(0.12, 0.72, beatProgress);
    extraYawRad = spinT * Math.PI * 2;
    const arc = 4 * spinT * (1 - spinT);
    y = arc * 0.34 + Math.abs(Math.sin(beatLocalTime * 6)) * 0.05;
    squashY = 1 + arc * 0.13;
    bodyRollRad = Math.sin(beatLocalTime * 6.5) * 0.07;
  } else if (style === 'peek_search') {
    const sway = Math.sin(beatLocalTime * 3.4);
    bodyPitchRad = 0.12 + Math.abs(sway) * 0.05;
    bodyRollRad = sway * 0.12;
    y = Math.abs(Math.sin(beatLocalTime * 6.8)) * (moveDist > 0.15 ? 0.12 : 0.05);
    squashY = 0.96 + Math.abs(sway) * 0.05;
  } else if (style === 'shy_wiggle') {
    const wig = Math.sin(beatLocalTime * 4.8);
    bodyRollRad = wig * 0.11;
    bodyPitchRad = 0.06;
    y = Math.abs(wig) * 0.04;
    squashY = 0.97 + Math.abs(wig) * 0.045;
  } else if (style === 'dance_groove') {
    const beat = beatLocalTime * 7.8;
    const bounce = Math.abs(Math.sin(beat));
    y = bounce * 0.16;
    bodyRollRad = Math.sin(beat * 0.5) * 0.11;
    bodyPitchRad = Math.cos(beat) * 0.05;
    squashY = 1 + (bounce - 0.4) * 0.12;
  } else {
    // idle_talk: lively speaking energy bounce + listener nod rhythm
    if (isSpeaking && speechEnergy > 0.05) {
      y = speechEnergy * 0.045 * Math.abs(Math.sin(beatLocalTime * 9.5));
      bodyPitchRad = 0.04 + speechEnergy * 0.045;
      bodyRollRad = Math.sin(beatLocalTime * 4.2) * 0.055 * (0.4 + speechEnergy);
      squashY += speechEnergy * 0.04;
    } else {
      bodyRollRad = Math.sin(beatLocalTime * 2.3) * 0.035;
    }
  }

  // Volume-preserving squash & stretch (X and Z widen when Y compresses!)
  const clampedY = clampNumber(squashY, 0.84, 1.18);
  const invXZ = 1 / Math.sqrt(clampedY);

  return {
    y,
    bodyPitchRad,
    bodyRollRad,
    extraYawRad,
    squashX: invXZ,
    squashY: clampedY,
    squashZ: invXZ,
  };
}

function buildActorFaceRig(
  mood: StoryMoodId,
  beatLocalTime: number,
  isSpeaking: boolean,
  speechEnergy: number,
  headYaw: number,
  headPitch: number,
): OneShotFaceRigState {
  let browRaise = 0.12;
  let browTilt = 0;
  let earPerk = 0.18;
  let blushBoost = 0.12;
  let headRoll = Math.sin(beatLocalTime * 2.8) * 0.06;

  if (mood === 'excited' || mood === 'joy') {
    browRaise = 0.48 + speechEnergy * 0.28;
    browTilt = 0.12;
    earPerk = 0.65 + speechEnergy * 0.25;
    blushBoost = 0.42;
    headRoll = Math.sin(beatLocalTime * 4.4) * 0.11;
  } else if (mood === 'laugh') {
    browRaise = 0.55;
    browTilt = 0.18;
    earPerk = 0.55;
    blushBoost = 0.78;
    headRoll = Math.sin(beatLocalTime * 7.2) * 0.14;
  } else if (mood === 'curious') {
    browRaise = 0.35;
    browTilt = -0.22;
    earPerk = 0.78;
    blushBoost = 0.15;
    headRoll = 0.14 + Math.sin(beatLocalTime * 2.4) * 0.06;
  } else if (mood === 'surprised') {
    browRaise = 0.92;
    browTilt = -0.15;
    earPerk = 0.95;
    blushBoost = 0.25;
    headRoll = Math.sin(beatLocalTime * 9.0) * 0.08;
  } else if (mood === 'shy') {
    browRaise = -0.12;
    browTilt = -0.45;
    earPerk = -0.42;
    blushBoost = 0.88;
    headRoll = -0.14 + Math.sin(beatLocalTime * 3.8) * 0.07;
  } else if (mood === 'smug') {
    browRaise = -0.05;
    browTilt = 0.42;
    earPerk = 0.25;
    blushBoost = 0.25;
    headRoll = 0.11;
  } else if (mood === 'angry') {
    browRaise = -0.58;
    browTilt = 0.75;
    earPerk = -0.55;
    blushBoost = 0.35;
  } else if (mood === 'cry') {
    browRaise = -0.25;
    browTilt = -0.68;
    earPerk = -0.65;
    blushBoost = 0.65;
  }

  if (isSpeaking && speechEnergy > 0.05) {
    browRaise = clampNumber(browRaise + speechEnergy * 0.18, -1, 1);
    earPerk = clampNumber(earPerk + speechEnergy * 0.16, -1, 1);
  }

  return {
    browRaise,
    browTilt,
    earPerk,
    blushBoost,
    headYaw,
    headPitch,
    headRoll,
  };
}

function buildActorMorphWeights(
  expressionId: string,
  mood: StoryMoodId,
  lipSync: LipSyncSample | null,
  beatLocalTime: number,
  isSpeaking: boolean,
): Record<string, number> {
  const base = {...getPresetMorphWeights(expressionId)};

  // Keep smile/eyebrows expressive during speech without fighting mouth visemes
  if (isSpeaking && lipSync && lipSync.active) {
    delete base['Mouth A'];
    delete base['Mouth I'];
    delete base['Mouth U'];
    delete base['Mouth E'];
    delete base['Mouth O'];
    delete base['Mouth MBP'];
    delete base['Mouth FV'];
    delete base['Mouth SZ'];
    delete base['Jaw Open'];
    delete base['Jaw Mid'];
    if (base.Smile) base.Smile *= 0.48;
    if (base.Grin) base.Grin *= 0.42;
    if (base.Laugh) base.Laugh *= 0.38;

    for (const [k, v] of Object.entries(lipSync.weights)) {
      base[k] = clampNumber(Math.max(base[k] ?? 0, v), 0, 1);
    }
  }

  // Expressive mood accents
  if (mood === 'excited' || mood === 'laugh') {
    base['Squint.L'] = Math.max(base['Squint.L'] ?? 0, 0.32);
    base['Squint.R'] = Math.max(base['Squint.R'] ?? 0, 0.32);
  } else if (mood === 'shy') {
    base.Flush = Math.max(base.Flush ?? 0, 0.78);
  } else if (mood === 'surprised') {
    base['Jaw Mid'] = Math.max(base['Jaw Mid'] ?? 0, isSpeaking ? 0.25 : 0.45);
  }

  // Natural 5-frame reaction blink on beat entry so eyes feel alive like Bluey
  if (beatLocalTime >= 0.14 && beatLocalTime <= 0.28) {
    const blink = Math.sin(((beatLocalTime - 0.14) / 0.14) * Math.PI);
    base['Blink.L'] = Math.max(base['Blink.L'] ?? 0, blink * 0.92);
    base['Blink.R'] = Math.max(base['Blink.R'] ?? 0, blink * 0.92);
  }

  return base;
}

/**
 * Pure deterministic evaluator: given a `StoryEpisode` and playback `timeSec`,
 * returns the exact choreography, squash-and-stretch, secondary face rig, 3D prop physics,
 * moving camera rig, Indonesian lip-sync, partner eyeline, and subtitle state.
 */
export function evaluateStoryDirectorAtTime(
  episode: StoryEpisode,
  timeSec: number,
): StoryDirectorFrame {
  const totalDur = Math.max(0.1, episode.durationSec);
  const clampedTime = clampNumber(timeSec, 0, totalDur);

  let beatIndex = episode.beats.length - 1;
  for (let i = 0; i < episode.beats.length; i++) {
    if (clampedTime < episode.beats[i].endSec || i === episode.beats.length - 1) {
      beatIndex = i;
      break;
    }
  }

  const beat = episode.beats[beatIndex];
  const beatLocalTime = Math.max(0, clampedTime - beat.startSec);
  const beatProgress = clampNumber(beatLocalTime / Math.max(0.1, beat.durationSec), 0, 1);
  const moveEase = easeInOutCubic(beatProgress);

  // Evaluate live animated 3D props first so actors can track moving props (e.g. flying beach ball!)
  const props: StoryPropFrameState[] = (beat.propCues ?? []).map((cue) =>
    evaluatePropCue(cue, beatLocalTime, beat.durationSec),
  );
  const primaryProp = props[0] ?? null;

  // Evaluate smooth moving cinema camera rig
  const camera = evaluateCameraRig(beat.cameraRig, beatLocalTime, beat.durationSec);

  // First pass: resolve floor positions so eyeline head-turns know exact partner coordinates
  const resolvedPos: Record<string, {x: number; z: number; rotY: number; moveDist: number}> = {};
  for (const member of episode.cast) {
    const cue = beat.actors[member.uid];
    const fromX = cue?.moveFrom?.x ?? member.initialX;
    const fromZ = cue?.moveFrom?.z ?? member.initialZ;
    const toX = cue?.moveTo?.x ?? fromX;
    const toZ = cue?.moveTo?.z ?? fromZ;
    const fromRot = cue?.moveFrom?.rotY ?? member.initialRotY;
    const toRot = cue?.moveTo?.rotY ?? fromRot;

    resolvedPos[member.uid] = {
      x: lerp(fromX, toX, moveEase),
      z: lerp(fromZ, toZ, moveEase),
      rotY: lerp(fromRot, toRot, moveEase),
      moveDist: Math.hypot(toX - fromX, toZ - fromZ),
    };
  }

  const lipSync =
    beat.speakerUid && beat.dialogue.trim().length > 0
      ? sampleIndonesianLipSync(beat.dialogue, beatLocalTime, beat.durationSec, beat.mood)
      : null;

  const actors: Record<string, StoryActorFrameState> = {};
  for (const member of episode.cast) {
    const cue = beat.actors[member.uid];
    const pos = resolvedPos[member.uid];
    const isSpeaking = beat.speakerUid === member.uid;
    const speechEnergy = isSpeaking ? (lipSync?.energy ?? 0) : 0;

    // Evaluate 12-Principles procedural body motion (hop, lean, squash-stretch, spin)
    const style: StoryMotionStyle =
      cue?.motionStyle ?? (pos.moveDist > 0.35 ? 'walk_bounce' : 'idle_talk');
    const bodyMotion = evaluateProceduralBodyMotion(
      style,
      beatLocalTime,
      beatProgress,
      isSpeaking,
      speechEnergy,
      pos.moveDist,
    );

    // Compute natural Bluey-style head-turn (eyeline) toward speaking partner, flying prop, or camera
    let targetWorldYaw = 0;
    let extraPropPitch = 0;
    const lookAt = cue?.lookAt ?? (isSpeaking ? 'camera' : 'speaker');
    if (lookAt === 'camera') {
      targetWorldYaw = 0;
    } else if (lookAt === 'left') {
      targetWorldYaw = -0.45;
    } else if (lookAt === 'right') {
      targetWorldYaw = 0.45;
    } else if (lookAt === 'prop' && primaryProp) {
      const dx = primaryProp.x - pos.x;
      const dz = primaryProp.z - pos.z;
      targetWorldYaw = Math.atan2(dx, Math.max(0.35, dz + 1.25));
      extraPropPitch = clampNumber(-(primaryProp.y - 0.85) * 0.22, -0.35, 0.22);
    } else {
      const targetUid = lookAt === 'speaker' ? beat.speakerUid : lookAt;
      const targetPos = targetUid && targetUid !== member.uid ? resolvedPos[targetUid] : null;
      if (targetPos) {
        const dx = targetPos.x - pos.x;
        const dz = targetPos.z - pos.z;
        targetWorldYaw = Math.atan2(dx, Math.max(0.35, dz + 1.4));
      }
    }

    const rawDeltaYaw = targetWorldYaw - pos.rotY;
    const headYaw = clampNumber(rawDeltaYaw * 0.62, -0.48, 0.48);
    const speakNod =
      isSpeaking && lipSync?.active
        ? Math.sin(beatLocalTime * 11.8) * 0.08 * lipSync.energy
        : Math.sin(beatLocalTime * 2.8) * 0.032;
    const headPitch = clampNumber(
      (beat.mood === 'shy' ? 0.09 : beat.mood === 'curious' ? -0.06 : 0) +
        extraPropPitch +
        speakNod,
      -0.34,
      0.26,
    );

    const morphWeights = buildActorMorphWeights(
      cue?.expressionId ?? 'smile',
      beat.mood,
      isSpeaking ? lipSync : null,
      beatLocalTime,
      isSpeaking,
    );

    const faceRig = buildActorFaceRig(
      beat.mood,
      beatLocalTime,
      isSpeaking,
      speechEnergy,
      headYaw,
      headPitch,
    );

    actors[member.uid] = {
      uid: member.uid,
      characterId: member.characterId,
      x: pos.x,
      y: bodyMotion.y,
      z: pos.z,
      rotY: pos.rotY + bodyMotion.extraYawRad,
      bodyPitchRad: bodyMotion.bodyPitchRad,
      bodyRollRad: bodyMotion.bodyRollRad,
      squashX: bodyMotion.squashX,
      squashY: bodyMotion.squashY,
      squashZ: bodyMotion.squashZ,
      clipSpeed: cue?.clipSpeed ?? 1.08,
      actionName: cue?.actionName ?? 'AN_Popo_06_sway',
      faceLayerClip: cue?.faceLayerClip ?? null,
      morphWeights,
      faceRig,
      handLeft: cue?.handLeft ?? 'Netral',
      handRight: cue?.handRight ?? 'Netral',
      headYaw,
      headPitch,
      isSpeaking,
      speechEnergy,
    };
  }

  const speakerMember = beat.speakerUid
    ? episode.cast.find((m) => m.uid === beat.speakerUid) ?? null
    : null;

  return {
    episodeId: episode.id,
    timeSec: clampedTime,
    durationSec: totalDur,
    beatIndex,
    beat,
    beatLocalTime,
    beatProgress,
    cameraShot: beat.cameraShot,
    camera,
    props,
    subtitle:
      beat.dialogue.trim().length > 0
        ? {
            speakerUid: beat.speakerUid,
            speakerName: speakerMember?.roleLabel ?? 'Narator',
            dialogue: beat.dialogue,
            mood: beat.mood,
            progress: lipSync?.progress ?? beatProgress,
          }
        : null,
    actors,
  };
}

/**
 * Immutably patches a single beat in an episode and recomputes continuous timestamps.
 */
export function updateBeatInEpisode(
  episode: StoryEpisode,
  beatId: string,
  patch: Partial<Omit<StoryBeat, 'id' | 'startSec' | 'endSec'>>,
): StoryEpisode {
  const nextBeats = episode.beats.map((b) =>
    b.id === beatId
      ? {
          ...b,
          ...patch,
          actors: patch.actors ? {...b.actors, ...patch.actors} : b.actors,
        }
      : b,
  );
  return recomputeEpisodeTimings({...episode, beats: nextBeats});
}

/**
 * Appends a new beat cloning the previous beat's actor positions as starting positions.
 */
export function addBeatToEpisode(episode: StoryEpisode): StoryEpisode {
  const lastBeat = episode.beats[episode.beats.length - 1];
  const nextActors: Record<string, StoryActorCue> = {};
  for (const member of episode.cast) {
    const prevCue = lastBeat?.actors[member.uid];
    const startX = prevCue?.moveTo?.x ?? prevCue?.moveFrom?.x ?? member.initialX;
    const startZ = prevCue?.moveTo?.z ?? prevCue?.moveFrom?.z ?? member.initialZ;
    const startRot = prevCue?.moveTo?.rotY ?? prevCue?.moveFrom?.rotY ?? member.initialRotY;
    nextActors[member.uid] = {
      actionName: member.characterId === 'naoki' ? 'MESHY_Happy_Sway_Standing' : 'AN_Mixamo_Cheering2',
      expressionId: 'grin',
      faceLayerClip: member.characterId === 'naoki' ? null : 'FACE_22_innocent_smile',
      lookAt: 'camera',
      motionStyle: 'hop_cheer',
      moveFrom: {x: startX, z: startZ, rotY: startRot},
      moveTo: {x: startX, z: startZ, rotY: startRot},
    };
  }

  const nextBeat: StoryBeat = {
    id: `beat_${Date.now().toString(36)}_${episode.beats.length + 1}`,
    title: `Adegan ${episode.beats.length + 1}`,
    durationSec: 3.4,
    startSec: episode.durationSec,
    endSec: episode.durationSec + 3.4,
    speakerUid: episode.cast[0]?.uid ?? null,
    dialogue: 'Halo semuanya! Ayo kita lanjutkan petualangannya!',
    mood: 'joy',
    cameraShot: 'medium',
    sfx: 'pop',
    actors: nextActors,
  };

  return recomputeEpisodeTimings({
    ...episode,
    beats: [...episode.beats, nextBeat],
  });
}

/**
 * Deletes a beat from an episode (keeping at least 1 beat) and recomputes timestamps.
 */
export function deleteBeatFromEpisode(episode: StoryEpisode, beatId: string): StoryEpisode {
  if (episode.beats.length <= 1) return episode;
  return recomputeEpisodeTimings({
    ...episode,
    beats: episode.beats.filter((b) => b.id !== beatId),
  });
}
