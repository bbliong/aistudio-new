import {useMemo, useState} from 'react';
import {
  ChevronDown,
  ChevronUp,
  Clapperboard,
  Film,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  Video,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  ActionClipDef,
  CameraPresetId,
  EXPRESSION_PRESETS,
  SHOT_PRESETS,
} from '../studio/catalog';
import {getCharacterById} from '../studio/stageLogic';
import {
  StoryActorCue,
  StoryBeat,
  StoryDirectorFrame,
  StoryEpisode,
  StoryLookTarget,
  StoryMoodId,
  StoryMotionStyle,
  StorySfxId,
} from '../studio/storyDirector';
import type {RenderProgress} from '../studio/stageVideoRecorder';

const MOTION_STYLE_OPTIONS: Array<{id: StoryMotionStyle; label: string}> = [
  {id: 'idle_talk', label: 'Dialog Santai'},
  {id: 'walk_bounce', label: 'Jalan Memantul'},
  {id: 'sprint_chase', label: 'Lari Ngebut'},
  {id: 'kick_super', label: 'Tendangan Super'},
  {id: 'hop_cheer', label: 'Lompat Ceria'},
  {id: 'gasp_recoil', label: 'Kaget Mundur'},
  {id: 'spin_joy', label: 'Putar 360°'},
  {id: 'peek_search', label: 'Intip Detektif'},
  {id: 'shy_wiggle', label: 'Malu-Malu'},
  {id: 'dance_groove', label: 'Joget Groovy'},
];

const MOOD_OPTIONS: Array<{id: StoryMoodId; label: string}> = [
  {id: 'joy', label: 'Ceria'},
  {id: 'excited', label: 'Semangat'},
  {id: 'curious', label: 'Penasaran'},
  {id: 'surprised', label: 'Kaget'},
  {id: 'laugh', label: 'Ketawa'},
  {id: 'smug', label: 'Pede'},
  {id: 'shy', label: 'Malu-malu'},
  {id: 'angry', label: 'Kesal'},
  {id: 'cry', label: 'Sedih'},
];

const SFX_OPTIONS: Array<{id: StorySfxId; label: string}> = [
  {id: 'none', label: 'Tanpa SFX'},
  {id: 'pop', label: 'Pop Kartun'},
  {id: 'boing', label: 'Boing Lompat'},
  {id: 'giggle', label: 'Tawa Kecil'},
  {id: 'gasp', label: 'Gasp Kaget'},
  {id: 'sparkle', label: 'Kilau Bintang'},
  {id: 'cheer', label: 'Sorak Yey!'},
  {id: 'footstep', label: 'Langkah Kaki'},
];

const MOOD_ACCENT: Record<StoryMoodId, string> = {
  joy: '#F6B93B',
  excited: '#E87A3E',
  curious: '#60A5FA',
  surprised: '#F472B6',
  laugh: '#34D399',
  smug: '#A78BFA',
  shy: '#FDA4AF',
  angry: '#EF4444',
  cry: '#93C5FD',
};

function formatTimeSec(sec: number): string {
  const safe = Math.max(0, sec);
  const mins = Math.floor(safe / 60);
  const rem = safe - mins * 60;
  return `${mins}:${rem.toFixed(1).padStart(4, '0')}`;
}

export interface StorySubtitleBannerProps {
  frame: StoryDirectorFrame | null;
  episode: StoryEpisode;
  dockExpanded: boolean;
  inline?: boolean;
}

export function StorySubtitleBanner({
  frame,
  episode,
  dockExpanded,
  inline = false,
}: StorySubtitleBannerProps) {
  if (!frame?.subtitle) return null;
  const {speakerUid, speakerName, dialogue, mood, progress} = frame.subtitle;
  const speakerMember = speakerUid
    ? episode.cast.find((c) => c.uid === speakerUid) ?? null
    : null;
  const speakerChar = speakerMember ? getCharacterById(speakerMember.characterId) : null;
  const badgeColor = speakerChar?.swatchColor ?? MOOD_ACCENT[mood] ?? '#E87A3E';

  return (
    <div
      data-testid="director-subtitle-banner"
      aria-live="polite"
      className={
        inline
          ? 'w-[min(92vw,720px)] pointer-events-none'
          : `fixed left-1/2 -translate-x-1/2 z-20 w-[min(92vw,720px)] pointer-events-none transition-all duration-200 ${
              dockExpanded ? 'top-[64px] sm:top-[70px]' : 'bottom-[148px] sm:bottom-[144px]'
            }`
      }
    >
      <div className="relative overflow-hidden rounded-2xl bg-[#FFFDF8]/[0.96] border-2 border-[#3C2B1E] shadow-[0_6px_0_rgba(60,43,30,0.34),0_14px_30px_rgba(0,0,0,0.28)] px-4 sm:px-5 py-3">
        <div className="flex items-start gap-3">
          <div className="flex items-center gap-2 shrink-0 pt-0.5">
            <span
              className="w-3 h-3 rounded-full border border-[#3C2B1E]/60 shrink-0"
              style={{backgroundColor: badgeColor}}
            />
            <span className="text-xs sm:text-sm font-extrabold tracking-tight text-[#3C2B1E] bg-[#F5E7CE] px-2.5 py-0.5 rounded-lg border border-[#3C2B1E]/25">
              {speakerName}
            </span>
          </div>
          <p
            data-testid="director-subtitle-text"
            className="text-sm sm:text-base font-bold leading-snug text-[#261B13] flex-1"
          >
            “{dialogue}”
          </p>
        </div>
        <div className="mt-2 h-1 w-full rounded-full bg-[#3C2B1E]/10 overflow-hidden">
          <div
            className="h-full rounded-full transition-[width] duration-75"
            style={{
              width: `${Math.round(Math.min(1, Math.max(0.03, progress)) * 100)}%`,
              backgroundColor: badgeColor,
            }}
          />
        </div>
      </div>
    </div>
  );
}

export interface StoryDirectorPanelProps {
  episodes: StoryEpisode[];
  activeEpisode: StoryEpisode;
  activeFrame: StoryDirectorFrame | null;
  timeSec: number;
  isPlaying: boolean;
  muted: boolean;
  isRecording: boolean;
  ffmpegAvailable?: boolean;
  renderProgress?: RenderProgress | null;
  renderSummary?: string;
  actions: ActionClipDef[];
  expanded: boolean;
  onToggleExpanded: () => void;
  onSelectEpisode: (episodeId: string) => void;
  onTogglePlay: () => void;
  onRestart: () => void;
  onSeek: (timeSec: number) => void;
  onToggleMute: () => void;
  onRecordEpisode: () => void;
  onResetEpisode: () => void;
  onUpdateBeat: (
    beatId: string,
    patch: Partial<Omit<StoryBeat, 'id' | 'startSec' | 'endSec'>>,
  ) => void;
  onAddBeat: () => void;
  onDeleteBeat: (beatId: string) => void;
  onClose: () => void;
}

export function StoryDirectorPanel({
  episodes,
  activeEpisode,
  activeFrame,
  timeSec,
  isPlaying,
  muted,
  isRecording,
  ffmpegAvailable = false,
  renderProgress = null,
  renderSummary,
  actions,
  expanded,
  onToggleExpanded,
  onSelectEpisode,
  onTogglePlay,
  onRestart,
  onSeek,
  onToggleMute,
  onRecordEpisode,
  onResetEpisode,
  onUpdateBeat,
  onAddBeat,
  onDeleteBeat,
  onClose,
}: StoryDirectorPanelProps) {
  const [selectedBeatId, setSelectedBeatId] = useState<string | null>(null);

  const currentBeat = useMemo(() => {
    if (selectedBeatId) {
      const explicit = activeEpisode.beats.find((b) => b.id === selectedBeatId);
      if (explicit) return explicit;
    }
    return activeFrame?.beat ?? activeEpisode.beats[0];
  }, [activeEpisode.beats, activeFrame?.beat, selectedBeatId]);

  const haloActions = useMemo(
    () => actions.filter((a) => !a.naokiOnly && a.rigFilter !== 'naoki'),
    [actions],
  );
  const naokiActions = useMemo(
    () =>
      actions.filter(
        (a) => Boolean(a.naokiOnly) || a.rigFilter === 'naoki' || a.rigFilter === 'both',
      ),
    [actions],
  );

  const playheadPct =
    activeEpisode.durationSec > 0
      ? Math.min(100, Math.max(0, (timeSec / activeEpisode.durationSec) * 100))
      : 0;

  const handleActorCuePatch = (uid: string, patch: Partial<StoryActorCue>) => {
    if (!currentBeat) return;
    const prevCue: StoryActorCue = currentBeat.actors[uid] ?? {
      actionName: 'AN_Popo_06_sway',
      expressionId: 'smile',
      lookAt: 'camera',
    };
    onUpdateBeat(currentBeat.id, {
      actors: {
        ...currentBeat.actors,
        [uid]: {
          ...prevCue,
          ...patch,
        },
      },
    });
  };

  return (
    <>
      {expanded && activeFrame && (
        <StorySubtitleBanner
          frame={activeFrame}
          episode={activeEpisode}
          dockExpanded={true}
        />
      )}
      <div className="fixed bottom-2.5 left-2.5 right-2.5 z-30 flex flex-col items-center gap-2 pointer-events-none">
        {!expanded && activeFrame && (
          <StorySubtitleBanner
            frame={activeFrame}
            episode={activeEpisode}
            dockExpanded={false}
            inline={true}
          />
        )}
        <section
          data-testid="story-director-panel"
          aria-label="Mode Sutradara Cerita & Timeline Dialog"
          className="pointer-events-auto w-full max-w-6xl rounded-2xl bg-[#181411]/[0.95] border border-[#FAF6F0]/16 shadow-[0_18px_48px_rgba(0,0,0,0.55)] backdrop-blur-md text-[#FAF6F0] overflow-hidden"
        >
      {/* Row 1: Episode Picker & Playback Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 border-b border-[#FAF6F0]/10 bg-[#201A16]/90">
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-[#E87A3E]/20 border border-[#E87A3E]/45 text-[#FFD2A6] text-xs font-bold shrink-0">
            <Clapperboard className="w-3.5 h-3.5 text-[#E87A3E]" />
            Sutradara
          </span>

          <div className="flex items-center gap-1 overflow-x-auto studio-scroll">
            {episodes.map((ep, idx) => {
              const active = ep.id === activeEpisode.id;
              return (
                <button
                  key={ep.id}
                  type="button"
                  data-testid={`director-ep-${ep.id}`}
                  aria-pressed={active}
                  onClick={() => {
                    setSelectedBeatId(null);
                    onSelectEpisode(ep.id);
                  }}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors border ${
                    active
                      ? 'bg-[#FFE082] text-[#181411] border-[#FFE082]'
                      : 'bg-[#2A231E] text-[#E6DDD3] border-[#FAF6F0]/10 hover:bg-[#362D27]'
                  }`}
                >
                  {idx + 1}. {ep.title}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            data-testid="director-btn-play"
            onClick={onTogglePlay}
            aria-label={isPlaying ? 'Jeda cerita' : 'Putar cerita'}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#E87A3E] hover:bg-[#F18B52] text-[#181411] text-xs font-bold transition-colors"
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
            <span>{isPlaying ? 'Jeda' : 'Putar'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setSelectedBeatId(null);
              onRestart();
            }}
            title="Ulang dari 0:00"
            aria-label="Ulang episode dari awal"
            className="p-1.5 rounded-lg bg-[#2A231E] hover:bg-[#382F29] border border-[#FAF6F0]/12 text-[#FAF6F0]"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            aria-pressed={!muted}
            title={muted ? 'Nyalakan suara dialog & SFX' : 'Bisukan suara dialog & SFX'}
            className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
              muted
                ? 'bg-[#2A231E] text-[#A89C90] border-[#FAF6F0]/10'
                : 'bg-[#263329] text-[#9BF0BD] border-[#76E3A1]/35'
            }`}
          >
            {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{muted ? 'Bisu' : 'Suara'}</span>
          </button>

          <button
            type="button"
            onClick={onRecordEpisode}
            aria-pressed={isRecording || Boolean(renderProgress)}
            title={
              ffmpegAvailable
                ? `Render offline frame-by-frame MP4 via FFmpeg${renderSummary ? ` (${renderSummary})` : ''}`
                : 'Rekam seluruh episode cerita menjadi video WebM'
            }
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-colors ${
              isRecording || renderProgress
                ? 'bg-[#C93B2B] text-[#FAF6F0] border-[#F28B7D]'
                : 'bg-[#2A231E] hover:bg-[#382F29] text-[#FAF6F0] border-[#FAF6F0]/12'
            }`}
          >
            <Video className="w-3.5 h-3.5 text-[#76E3A1]" />
            <span className="hidden md:inline">
              {renderProgress
                ? `Batal (${renderProgress.percent}%)`
                : isRecording
                  ? 'Stop Rekam'
                  : ffmpegAvailable
                    ? 'Render MP4'
                    : 'Rekam'}
            </span>
          </button>

          <button
            type="button"
            data-testid="director-btn-toggle-editor"
            onClick={onToggleExpanded}
            aria-expanded={expanded}
            className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg bg-[#2A231E] hover:bg-[#382F29] border border-[#FAF6F0]/12 text-xs font-medium text-[#FAF6F0]"
          >
            {expanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{expanded ? 'Ringkas' : 'Edit Dialog'}</span>
          </button>

          <button
            type="button"
            data-testid="director-btn-close"
            onClick={onClose}
            title="Tutup Mode Sutradara"
            aria-label="Tutup Mode Sutradara"
            className="p-1.5 rounded-lg bg-[#2A231E] hover:bg-[#4A2520] border border-[#FAF6F0]/12 text-[#E6DDD3] hover:text-white"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Row 2: Visual Multi-Beat Timeline Track */}
      <div className="px-3 py-2 bg-[#16120F]">
        <div className="flex items-center justify-between gap-3 mb-1.5 text-[11px] text-[#BFB3A6]">
          <div className="flex items-center gap-2 min-w-0">
            <Film className="w-3.5 h-3.5 text-[#FFE082] shrink-0" />
            <span className="font-semibold text-[#FAF6F0] truncate">
              {activeFrame ? `Adegan ${activeFrame.beatIndex + 1}/${activeEpisode.beats.length}: ${activeFrame.beat.title}` : activeEpisode.title}
            </span>
            <span className="hidden md:inline text-[#A89C90] truncate">· {activeEpisode.subtitle}</span>
          </div>
          <div className="flex items-center gap-2 shrink-0 font-mono text-[11px]">
            <span className="text-[#FFE082] font-semibold">{formatTimeSec(timeSec)}</span>
            <span className="text-[#857A6F]">/ {formatTimeSec(activeEpisode.durationSec)}</span>
          </div>
        </div>

        {/* Interactive Timeline Blocks + Playhead */}
        <div className="relative rounded-xl bg-[#241E1A] p-1 border border-[#FAF6F0]/10">
          <div className="flex gap-1 w-full">
            {activeEpisode.beats.map((beat, index) => {
              const widthPct = Math.max(
                8,
                (beat.durationSec / Math.max(0.1, activeEpisode.durationSec)) * 100,
              );
              const isLiveBeat = activeFrame?.beat.id === beat.id;
              const isSelected = currentBeat?.id === beat.id;
              const speaker = beat.speakerUid
                ? activeEpisode.cast.find((c) => c.uid === beat.speakerUid)
                : null;
              const speakerChar = speaker ? getCharacterById(speaker.characterId) : null;
              const swatch = speakerChar?.swatchColor ?? MOOD_ACCENT[beat.mood];

              return (
                <button
                  key={beat.id}
                  type="button"
                  data-testid={`director-beat-${index}`}
                  onClick={() => {
                    setSelectedBeatId(beat.id);
                    onSeek(beat.startSec + 0.05);
                  }}
                  style={{width: `${widthPct}%`}}
                  className={`relative text-left rounded-lg px-2 py-1.5 transition-all overflow-hidden border ${
                    isLiveBeat
                      ? 'bg-[#362B22] border-[#FFE082] shadow-[inset_0_0_0_1px_rgba(255,224,130,0.35)]'
                      : isSelected
                        ? 'bg-[#2E251F] border-[#E87A3E]/80'
                        : 'bg-[#1D1815] border-[#FAF6F0]/8 hover:bg-[#29221D]'
                  }`}
                >
                  <div
                    className="absolute left-0 top-0 bottom-0 w-1"
                    style={{backgroundColor: swatch}}
                  />
                  <div className="pl-1.5 min-w-0">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[10px] font-bold text-[#FAF6F0] truncate">
                        {index + 1}. {speaker?.roleLabel ?? 'Narator'}
                      </span>
                      <span className="text-[9px] font-mono text-[#B7AA9D] shrink-0">
                        {beat.durationSec.toFixed(1)}s
                      </span>
                    </div>
                    <p className="text-[10px] text-[#BFB3A6] truncate leading-tight mt-0.5">
                      {beat.dialogue || beat.title}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Live Playhead Indicator */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-[#FFE082] shadow-[0_0_8px_rgba(255,224,130,0.95)] transition-[left] duration-75"
            style={{left: `${playheadPct}%`}}
          />
        </div>
      </div>

      {/* Row 3: Expandable Dialogue & Beat Choreography Editor */}
      {expanded && currentBeat && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 px-3 py-2.5 border-t border-[#FAF6F0]/10 bg-[#1B1613] max-h-[210px] overflow-y-auto studio-scroll">
          {/* Left: Dialogue Script + Beat Timing / Camera / SFX */}
          <div className="lg:col-span-6 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="director-dialogue-textarea"
                className="text-[11px] font-semibold text-[#F5D2A8] flex items-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#FFE082]" />
                Dialog Indonesia (Otomatis Lip-Sync & Subtitle)
              </label>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedBeatId(null);
                    onAddBeat();
                  }}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#2A231E] hover:bg-[#382F29] border border-[#FAF6F0]/14 text-[11px] font-semibold text-[#9BF0BD]"
                >
                  <Plus className="w-3 h-3" />
                  Adegan
                </button>
                {activeEpisode.beats.length > 1 && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedBeatId(null);
                      onDeleteBeat(currentBeat.id);
                    }}
                    title="Hapus adegan ini"
                    aria-label="Hapus adegan ini"
                    className="p-1 rounded-md bg-[#2A231E] hover:bg-[#4A2520] border border-[#FAF6F0]/12 text-[#F2A097]"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setSelectedBeatId(null);
                    onResetEpisode();
                  }}
                  title="Kembalikan naskah contoh asli"
                  className="px-2 py-0.5 rounded-md bg-[#2A231E] hover:bg-[#382F29] border border-[#FAF6F0]/12 text-[10px] text-[#BFB3A6]"
                >
                  Reset
                </button>
              </div>
            </div>

            <textarea
              id="director-dialogue-textarea"
              data-testid="director-dialogue-input"
              rows={2}
              value={currentBeat.dialogue}
              onChange={(e) => onUpdateBeat(currentBeat.id, {dialogue: e.target.value})}
              placeholder="Tulis dialog karakter dalam Bahasa Indonesia..."
              className="w-full rounded-xl bg-[#120F0D] border border-[#FAF6F0]/16 focus:border-[#FFE082] focus:outline-none px-3 py-2 text-xs text-[#FAF6F0] leading-relaxed resize-none"
            />

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              <label className="block">
                <span className="block text-[10px] text-[#A89C90] mb-0.5">Pembicara</span>
                <select
                  value={currentBeat.speakerUid ?? ''}
                  onChange={(e) =>
                    onUpdateBeat(currentBeat.id, {
                      speakerUid: e.target.value || null,
                    })
                  }
                  className="w-full rounded-lg bg-[#241E1A] border border-[#FAF6F0]/12 px-2 py-1 text-[11px] text-[#FAF6F0]"
                >
                  <option value="">Narator</option>
                  {activeEpisode.cast.map((m) => (
                    <option key={m.uid} value={m.uid}>
                      {m.roleLabel}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="block text-[10px] text-[#A89C90] mb-0.5">Kamera</span>
                <select
                  value={currentBeat.cameraShot}
                  onChange={(e) =>
                    onUpdateBeat(currentBeat.id, {
                      cameraShot: e.target.value as CameraPresetId,
                    })
                  }
                  className="w-full rounded-lg bg-[#241E1A] border border-[#FAF6F0]/12 px-2 py-1 text-[11px] text-[#FAF6F0]"
                >
                  {SHOT_PRESETS.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="block text-[10px] text-[#A89C90] mb-0.5">Suasana</span>
                <select
                  value={currentBeat.mood}
                  onChange={(e) =>
                    onUpdateBeat(currentBeat.id, {mood: e.target.value as StoryMoodId})
                  }
                  className="w-full rounded-lg bg-[#241E1A] border border-[#FAF6F0]/12 px-2 py-1 text-[11px] text-[#FAF6F0]"
                >
                  {MOOD_OPTIONS.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="block text-[10px] text-[#A89C90] mb-0.5">
                  Durasi ({currentBeat.durationSec.toFixed(1)}s)
                </span>
                <input
                  type="range"
                  min={1.5}
                  max={8.0}
                  step={0.2}
                  value={currentBeat.durationSec}
                  onChange={(e) =>
                    onUpdateBeat(currentBeat.id, {durationSec: Number(e.target.value)})
                  }
                  className="w-full accent-[#E87A3E] mt-1"
                />
              </label>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-[10px] text-[#A89C90] shrink-0">Efek Suara:</span>
              <select
                value={currentBeat.sfx ?? 'none'}
                onChange={(e) =>
                  onUpdateBeat(currentBeat.id, {sfx: e.target.value as StorySfxId})
                }
                className="rounded-lg bg-[#241E1A] border border-[#FAF6F0]/12 px-2 py-1 text-[11px] text-[#FAF6F0]"
              >
                {SFX_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Right: Per-Actor Animation, Expression & Partner Eyeline */}
          <div className="lg:col-span-6 space-y-1.5">
            <div className="text-[11px] font-semibold text-[#A4D8FF]">
              Akting & Arah Pandang Aktor di Adegan Ini
            </div>
            <div className="space-y-1.5">
              {activeEpisode.cast.map((member) => {
                const charDef = getCharacterById(member.characterId);
                const cue = currentBeat.actors[member.uid];
                const rigActions = charDef.rigType === 'naoki' ? naokiActions : haloActions;
                const visibleRigActions = rigActions.slice(0, 140);
                const currentActionName = cue?.actionName ?? visibleRigActions[0]?.action ?? '';
                const currentActionMeta = rigActions.find((a) => a.action === currentActionName);
                const hasCurrentInVisible = visibleRigActions.some(
                  (a) => a.action === currentActionName,
                );

                return (
                  <div
                    key={member.uid}
                    className="grid grid-cols-12 items-center gap-1.5 rounded-xl bg-[#241E1A]/90 border border-[#FAF6F0]/10 px-2.5 py-1.5"
                  >
                    <div className="col-span-2 flex items-center gap-1.5 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{backgroundColor: charDef.swatchColor}}
                      />
                      <span className="text-[11px] font-bold text-[#FAF6F0] truncate">
                        {member.roleLabel}
                      </span>
                    </div>

                    <select
                      aria-label={`Animasi ${member.roleLabel}`}
                      value={currentActionName}
                      onChange={(e) =>
                        handleActorCuePatch(member.uid, {actionName: e.target.value})
                      }
                      className="col-span-3 rounded-lg bg-[#181411] border border-[#FAF6F0]/12 px-1.5 py-1 text-[10px] text-[#FAF6F0] truncate"
                    >
                      {!hasCurrentInVisible && currentActionName && (
                        <option value={currentActionName}>
                          {currentActionMeta?.title ?? currentActionName}
                        </option>
                      )}
                      {visibleRigActions.map((act) => (
                        <option key={act.action} value={act.action}>
                          {act.title}
                        </option>
                      ))}
                    </select>

                    <select
                      aria-label={`Gaya gerak ${member.roleLabel}`}
                      value={cue?.motionStyle ?? 'idle_talk'}
                      onChange={(e) =>
                        handleActorCuePatch(member.uid, {
                          motionStyle: e.target.value as StoryMotionStyle,
                        })
                      }
                      className="col-span-3 rounded-lg bg-[#181411] border border-[#FAF6F0]/12 px-1.5 py-1 text-[10px] text-[#FFD2A6]"
                    >
                      {MOTION_STYLE_OPTIONS.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.label}
                        </option>
                      ))}
                    </select>

                    <select
                      aria-label={`Ekspresi ${member.roleLabel}`}
                      value={cue?.expressionId ?? 'smile'}
                      onChange={(e) =>
                        handleActorCuePatch(member.uid, {expressionId: e.target.value})
                      }
                      className="col-span-2 rounded-lg bg-[#181411] border border-[#FAF6F0]/12 px-1.5 py-1 text-[10px] text-[#FAF6F0]"
                    >
                      {EXPRESSION_PRESETS.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.label}
                        </option>
                      ))}
                    </select>

                    <select
                      aria-label={`Arah pandang ${member.roleLabel}`}
                      value={cue?.lookAt ?? 'camera'}
                      onChange={(e) =>
                        handleActorCuePatch(member.uid, {
                          lookAt: e.target.value as StoryLookTarget,
                        })
                      }
                      className="col-span-2 rounded-lg bg-[#181411] border border-[#FAF6F0]/12 px-1.5 py-1 text-[10px] text-[#FAF6F0]"
                    >
                      <option value="camera">Kamera</option>
                      <option value="speaker">Pembicara</option>
                      <option value="prop">Properti</option>
                      <option value="left">Kiri</option>
                      <option value="right">Kanan</option>
                      {activeEpisode.cast
                        .filter((other) => other.uid !== member.uid)
                        .map((other) => (
                          <option key={other.uid} value={other.uid}>
                            {other.roleLabel}
                          </option>
                        ))}
                    </select>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
        </section>
      </div>
    </>
  );
}
