import {ChildProcessByStdio, execFile, spawn} from 'node:child_process';
import {randomUUID} from 'node:crypto';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import type {Readable, Writable} from 'node:stream';
import {promisify} from 'node:util';

const execFileAsync = promisify(execFile);

export type FrameImageFormat = 'jpeg' | 'png';

export type FfmpegPreset = 'ultrafast' | 'veryfast' | 'fast' | 'medium' | 'slow';

export interface FfmpegCapabilities {
  available: boolean;
  ffmpegPath: string | null;
  hasLibx264: boolean;
  version: string | null;
  maxWidth: number;
  maxHeight: number;
}

export interface StartRenderSessionOptions {
  width: number;
  height: number;
  fps: number;
  frameFormat?: FrameImageFormat;
  crf?: number;
  preset?: FfmpegPreset;
  filename?: string;
}

export interface StartedRenderSessionInfo {
  sessionId: string;
  filename: string;
  width: number;
  height: number;
  fps: number;
  frameFormat: FrameImageFormat;
  codec: 'libx264' | 'mpeg4';
}

export interface FinishedRenderInfo {
  sessionId: string;
  filename: string;
  bytes: number;
  frameCount: number;
  durationSec: number;
  outputPath: string;
}

const MAX_ACTIVE_SESSIONS = 2;
const IDLE_SESSION_TTL_MS = 5 * 60 * 1000;
const FINISHED_DOWNLOAD_TTL_MS = 10 * 60 * 1000;
const MAX_STDERR_TAIL_BYTES = 4096;
const DEFAULT_RENDER_DIR = path.join(os.tmpdir(), 'halo-stage-renders');

const ALLOWED_PRESETS = new Set<FfmpegPreset>([
  'ultrafast',
  'veryfast',
  'fast',
  'medium',
  'slow',
]);

export function sanitizeRenderFilename(name?: string): string {
  const base = path.basename((name || 'halo-stage-render').trim());
  const withoutExt = base.replace(/\.(mp4|webm|mov|mkv)$/i, '');
  const slug = withoutExt
    .replace(/[^a-zA-Z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 96);
  return `${slug || 'halo-stage-render'}.mp4`;
}

export function normalizeDimensions(
  width: number,
  height: number,
): {width: number; height: number} {
  const safeW = Number.isFinite(width) ? width : 1280;
  const safeH = Number.isFinite(height) ? height : 720;
  const clampedW = Math.max(320, Math.min(3840, safeW));
  const clampedH = Math.max(180, Math.min(2160, safeH));
  const evenW = Math.max(320, Math.round(clampedW / 2) * 2);
  const evenH = Math.max(180, Math.round(clampedH / 2) * 2);
  return {width: evenW, height: evenH};
}

export function buildFfmpegArgs(opts: {
  width: number;
  height: number;
  fps: number;
  frameFormat: FrameImageFormat;
  crf: number;
  preset: string;
  hasLibx264: boolean;
  outPath: string;
  audioPath?: string;
}): string[] {
  const fps = Math.max(1, Math.min(120, Number.isFinite(opts.fps) ? opts.fps : 24));
  const crf = Math.max(0, Math.min(51, Math.round(Number.isFinite(opts.crf) ? opts.crf : 18)));
  const vcodecInput = opts.frameFormat === 'png' ? 'png' : 'mjpeg';
  const args: string[] = [
    '-y',
    '-f',
    'image2pipe',
    '-vcodec',
    vcodecInput,
    '-framerate',
    String(fps),
    '-i',
    '-',
  ];

  if (opts.audioPath) {
    args.push('-i', opts.audioPath);
  }

  if (opts.hasLibx264) {
    args.push(
      '-c:v',
      'libx264',
      '-preset',
      opts.preset || 'veryfast',
      '-crf',
      String(crf),
      '-pix_fmt',
      'yuv420p',
    );
  } else {
    args.push('-c:v', 'mpeg4', '-q:v', '3', '-pix_fmt', 'yuv420p');
  }

  if (opts.audioPath) {
    args.push('-c:a', 'aac', '-b:a', '160k', '-shortest');
  } else {
    args.push('-an');
  }

  args.push('-movflags', '+faststart', opts.outPath);
  return args;
}

function getFfmpegCandidates(): string[] {
  const list: string[] = [];
  if (process.env.FFMPEG_BIN && process.env.FFMPEG_BIN.trim().length > 0) {
    list.push(process.env.FFMPEG_BIN.trim());
  }
  list.push(
    'ffmpeg',
    'C:\\Program Files (x86)\\FormatFactory\\ffmpeg.exe',
    'C:\\Program Files\\ffmpeg\\bin\\ffmpeg.exe',
    'C:\\ffmpeg\\bin\\ffmpeg.exe',
    'C:\\ProgramData\\chocolatey\\bin\\ffmpeg.exe',
    '/usr/bin/ffmpeg',
    '/usr/local/bin/ffmpeg',
    '/opt/homebrew/bin/ffmpeg',
  );
  return Array.from(new Set(list));
}

async function probeFfmpegCandidate(
  candidate: string,
): Promise<{ffmpegPath: string; hasLibx264: boolean; version: string} | null> {
  if (candidate !== 'ffmpeg' && !fs.existsSync(candidate)) {
    return null;
  }
  try {
    const {stdout, stderr} = await execFileAsync(candidate, ['-version'], {
      timeout: 5000,
      windowsHide: true,
      maxBuffer: 1024 * 1024,
    });
    const combined = `${stdout ?? ''}\n${stderr ?? ''}`;
    if (!combined.trim() || /--disable-ffmpeg/i.test(combined)) {
      return null;
    }
    const firstLine = combined.split(/\r?\n/)[0]?.trim() || 'ffmpeg';
    let hasLibx264 = /--enable-libx264/i.test(combined);
    if (!hasLibx264) {
      try {
        const enc = await execFileAsync(candidate, ['-hide_banner', '-encoders'], {
          timeout: 5000,
          windowsHide: true,
          maxBuffer: 1024 * 1024,
        });
        hasLibx264 = /\blibx264\b/.test(`${enc.stdout ?? ''}\n${enc.stderr ?? ''}`);
      } catch {
        hasLibx264 = false;
      }
    }
    return {ffmpegPath: candidate, hasLibx264, version: firstLine};
  } catch {
    return null;
  }
}

export async function resolveFfmpegBinary(): Promise<FfmpegCapabilities> {
  const candidates = getFfmpegCandidates();
  let fallback: {ffmpegPath: string; hasLibx264: boolean; version: string} | null = null;

  for (const candidate of candidates) {
    const info = await probeFfmpegCandidate(candidate);
    if (!info) continue;
    if (info.hasLibx264) {
      return {
        available: true,
        ffmpegPath: info.ffmpegPath,
        hasLibx264: true,
        version: info.version,
        maxWidth: 3840,
        maxHeight: 2160,
      };
    }
    if (!fallback) {
      fallback = info;
    }
  }

  if (fallback) {
    return {
      available: true,
      ffmpegPath: fallback.ffmpegPath,
      hasLibx264: false,
      version: fallback.version,
      maxWidth: 3840,
      maxHeight: 2160,
    };
  }

  return {
    available: false,
    ffmpegPath: null,
    hasLibx264: false,
    version: null,
    maxWidth: 3840,
    maxHeight: 2160,
  };
}

interface ActiveSession {
  sessionId: string;
  filename: string;
  outputPath: string;
  width: number;
  height: number;
  fps: number;
  frameFormat: FrameImageFormat;
  codec: 'libx264' | 'mpeg4';
  proc: ChildProcessByStdio<Writable, null, Readable>;
  exitPromise: Promise<{code: number | null; signal: NodeJS.Signals | null; error: Error | null}>;
  stderrTail: string;
  frameCount: number;
  state: 'active' | 'finishing' | 'finished' | 'cancelled' | 'failed';
  createdAt: number;
  lastActivityAt: number;
  finishedInfo: FinishedRenderInfo | null;
  idleTimer: NodeJS.Timeout | null;
}

export class VideoRenderSessionManager {
  private sessions = new Map<string, ActiveSession>();
  private capabilitiesPromise: Promise<FfmpegCapabilities> | null = null;
  private renderDir: string;

  constructor(renderDir = DEFAULT_RENDER_DIR) {
    this.renderDir = renderDir;
  }

  public getCapabilities(forceRefresh = false): Promise<FfmpegCapabilities> {
    if (!this.capabilitiesPromise || forceRefresh) {
      this.capabilitiesPromise = resolveFfmpegBinary();
    }
    return this.capabilitiesPromise;
  }

  private countActiveSessions(): number {
    let count = 0;
    for (const s of this.sessions.values()) {
      if (s.state === 'active' || s.state === 'finishing') {
        count += 1;
      }
    }
    return count;
  }

  private scheduleSessionCleanup(session: ActiveSession, ttlMs: number): void {
    if (session.idleTimer) {
      clearTimeout(session.idleTimer);
    }
    session.idleTimer = setTimeout(() => {
      void this.cancelSession(session.sessionId);
    }, ttlMs);
    if (typeof session.idleTimer.unref === 'function') {
      session.idleTimer.unref();
    }
  }

  public async startSession(opts: StartRenderSessionOptions): Promise<StartedRenderSessionInfo> {
    const caps = await this.getCapabilities();
    if (!caps.available || !caps.ffmpegPath) {
      throw new Error(
        'FFmpeg tidak ditemukan di server. Pastikan ffmpeg tersedia di PATH atau atur env FFMPEG_BIN.',
      );
    }

    if (this.countActiveSessions() >= MAX_ACTIVE_SESSIONS) {
      throw new Error(
        `Maksimal ${MAX_ACTIVE_SESSIONS} sesi render FFmpeg aktif secara bersamaan. Tunggu sesi sebelumnya selesai atau batalkan.`,
      );
    }

    const {width, height} = normalizeDimensions(opts.width, opts.height);
    const fps = Math.max(1, Math.min(120, Math.round(Number.isFinite(opts.fps) ? opts.fps : 24)));
    const frameFormat: FrameImageFormat = opts.frameFormat === 'png' ? 'png' : 'jpeg';
    const crf =
      typeof opts.crf === 'number' && Number.isFinite(opts.crf)
        ? Math.max(0, Math.min(51, Math.round(opts.crf)))
        : 18;
    const preset: FfmpegPreset =
      opts.preset && ALLOWED_PRESETS.has(opts.preset) ? opts.preset : 'veryfast';
    const filename = sanitizeRenderFilename(opts.filename);

    await fsp.mkdir(this.renderDir, {recursive: true});
    const sessionId = randomUUID();
    const outputPath = path.join(this.renderDir, `${sessionId}-${filename}`);
    const codec: 'libx264' | 'mpeg4' = caps.hasLibx264 ? 'libx264' : 'mpeg4';

    const args = buildFfmpegArgs({
      width,
      height,
      fps,
      frameFormat,
      crf,
      preset,
      hasLibx264: caps.hasLibx264,
      outPath: outputPath,
    });

    const proc = spawn(caps.ffmpegPath, args, {
      stdio: ['pipe', 'ignore', 'pipe'],
      windowsHide: true,
    });

    const session: ActiveSession = {
      sessionId,
      filename,
      outputPath,
      width,
      height,
      fps,
      frameFormat,
      codec,
      proc,
      exitPromise: Promise.resolve({code: null, signal: null, error: null}),
      stderrTail: '',
      frameCount: 0,
      state: 'active',
      createdAt: Date.now(),
      lastActivityAt: Date.now(),
      finishedInfo: null,
      idleTimer: null,
    };

    proc.stderr.on('data', (chunk: Buffer) => {
      const next = session.stderrTail + chunk.toString('utf8');
      session.stderrTail =
        next.length > MAX_STDERR_TAIL_BYTES ? next.slice(-MAX_STDERR_TAIL_BYTES) : next;
    });

    proc.stdin.on('error', (err) => {
      if (session.state === 'active') {
        session.stderrTail = `${session.stderrTail}\n[stdin error] ${err.message}`.slice(
          -MAX_STDERR_TAIL_BYTES,
        );
      }
    });

    session.exitPromise = new Promise((resolve) => {
      let settled = false;
      proc.once('error', (err) => {
        if (!settled) {
          settled = true;
          resolve({code: null, signal: null, error: err});
        }
      });
      proc.once('close', (code, signal) => {
        if (!settled) {
          settled = true;
          resolve({code, signal, error: null});
        }
      });
    });

    this.sessions.set(sessionId, session);
    this.scheduleSessionCleanup(session, IDLE_SESSION_TTL_MS);

    return {
      sessionId,
      filename,
      width,
      height,
      fps,
      frameFormat,
      codec,
    };
  }

  public async writeFrame(sessionId: string, frameBuffer: Buffer): Promise<{frameCount: number}> {
    const session = this.sessions.get(sessionId);
    if (!session) {
      throw new Error('Sesi render tidak ditemukan atau sudah kedaluwarsa.');
    }
    if (session.state !== 'active') {
      throw new Error(`Sesi render tidak aktif (${session.state}).`);
    }
    if (!Buffer.isBuffer(frameBuffer) || frameBuffer.length === 0) {
      throw new Error('Buffer frame kosong.');
    }
    if (session.proc.stdin.destroyed || !session.proc.stdin.writable) {
      throw new Error(`FFmpeg stdin sudah tertutup. ${session.stderrTail.slice(-400)}`);
    }

    session.lastActivityAt = Date.now();
    this.scheduleSessionCleanup(session, IDLE_SESSION_TTL_MS);

    await new Promise<void>((resolve, reject) => {
      const onError = (err: Error) => {
        session.proc.stdin.off('drain', onDrain);
        reject(new Error(`Gagal menulis frame ke FFmpeg: ${err.message}`));
      };
      const onDrain = () => {
        session.proc.stdin.off('error', onError);
        resolve();
      };
      session.proc.stdin.once('error', onError);
      const ok = session.proc.stdin.write(frameBuffer, (err) => {
        if (err) {
          session.proc.stdin.off('drain', onDrain);
          session.proc.stdin.off('error', onError);
          reject(new Error(`Gagal menulis frame ke FFmpeg: ${err.message}`));
        }
      });
      if (ok) {
        session.proc.stdin.off('error', onError);
        resolve();
      } else {
        session.proc.stdin.once('drain', onDrain);
      }
    });

    session.frameCount += 1;
    return {frameCount: session.frameCount};
  }

  public async finishSession(sessionId: string): Promise<FinishedRenderInfo> {
    const session = this.sessions.get(sessionId);
    if (!session) {
      throw new Error('Sesi render tidak ditemukan atau sudah kedaluwarsa.');
    }
    if (session.state === 'finished' && session.finishedInfo) {
      return session.finishedInfo;
    }
    if (session.state !== 'active') {
      throw new Error(`Tidak dapat menyelesaikan sesi dalam status ${session.state}.`);
    }
    if (session.frameCount <= 0) {
      await this.cancelSession(sessionId);
      throw new Error('Tidak ada frame yang dikirim ke FFmpeg.');
    }

    session.state = 'finishing';
    session.lastActivityAt = Date.now();

    if (!session.proc.stdin.destroyed && session.proc.stdin.writable) {
      session.proc.stdin.end();
    }

    const {code, signal, error} = await session.exitPromise;
    if (error || code !== 0) {
      session.state = 'failed';
      await fsp.rm(session.outputPath, {force: true}).catch(() => {});
      this.sessions.delete(sessionId);
      const tail = session.stderrTail.slice(-800).trim();
      throw new Error(
        `FFmpeg gagal (code=${code ?? 'null'}, signal=${signal ?? 'null'})${error ? `: ${error.message}` : ''}${tail ? `\n${tail}` : ''}`,
      );
    }

    let stat: fs.Stats;
    try {
      stat = await fsp.stat(session.outputPath);
    } catch {
      session.state = 'failed';
      this.sessions.delete(sessionId);
      throw new Error('File MP4 hasil FFmpeg tidak ditemukan.');
    }

    if (stat.size <= 0) {
      session.state = 'failed';
      await fsp.rm(session.outputPath, {force: true}).catch(() => {});
      this.sessions.delete(sessionId);
      throw new Error('File MP4 hasil FFmpeg kosong.');
    }

    const info: FinishedRenderInfo = {
      sessionId: session.sessionId,
      filename: session.filename,
      bytes: stat.size,
      frameCount: session.frameCount,
      durationSec: session.frameCount / session.fps,
      outputPath: session.outputPath,
    };

    session.state = 'finished';
    session.finishedInfo = info;
    this.scheduleSessionCleanup(session, FINISHED_DOWNLOAD_TTL_MS);
    return info;
  }

  public getDownloadInfo(sessionId: string): FinishedRenderInfo | null {
    const session = this.sessions.get(sessionId);
    if (!session || session.state !== 'finished' || !session.finishedInfo) {
      return null;
    }
    session.lastActivityAt = Date.now();
    this.scheduleSessionCleanup(session, FINISHED_DOWNLOAD_TTL_MS);
    return session.finishedInfo;
  }

  public async cancelSession(sessionId: string): Promise<boolean> {
    const session = this.sessions.get(sessionId);
    if (!session) return false;
    this.sessions.delete(sessionId);
    if (session.idleTimer) {
      clearTimeout(session.idleTimer);
      session.idleTimer = null;
    }
    if (session.state === 'active' || session.state === 'finishing') {
      session.state = 'cancelled';
      try {
        if (!session.proc.stdin.destroyed) {
          session.proc.stdin.destroy();
        }
      } catch {
        // ignore
      }
      try {
        session.proc.kill('SIGKILL');
      } catch {
        // ignore
      }
      await Promise.race([
        session.exitPromise,
        new Promise<void>((r) => setTimeout(r, 1500)),
      ]);
    }
    await fsp.rm(session.outputPath, {force: true}).catch(() => {});
    return true;
  }

  public async disposeAll(): Promise<void> {
    const ids = Array.from(this.sessions.keys());
    await Promise.all(ids.map((id) => this.cancelSession(id)));
  }
}
