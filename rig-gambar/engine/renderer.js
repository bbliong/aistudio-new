/**
 * PuppetStageRenderer — Thin stage orchestrator for Puppet Studio 2D.
 *
 * Delegates asset loading, camera math, multi-rig evaluation, body skinning,
 * pluggable accessories, and environmental compositing to dedicated modules.
 * See `AGENTS.md` for architecture boundaries and contribution rules.
 */
import { getAccessoryMode } from "./accessories/index.js";
import { drawRiggedBody } from "./actor_drawer.js";
import { fetchJson, loadSceneAssets, normalizeRelPath } from "./assets.js";
import { evaluateCamera as evaluateSceneCamera } from "./camera.js";
import {
  applyActorLightingPass,
  buildActorFilterString,
  drawGroundShadow,
  drawLightning,
  drawOcclusionMasks,
  drawRainWeather,
  drawSceneAtmosphere,
  drawSunBeams,
} from "./compositing.js";
import { createMultiRigEvaluators, evaluateCutCamera, inspectMultiRigFrame, resolveActiveCut } from "./multi_rig.js";
import { createPathEvaluator, createWorldProjectors } from "./path.js";
import { createPropEvaluator, drawProp, drawPropShadow } from "./props.js";
import { evaluateRig, getExpressionAtTime, showMotionArcsAtTime } from "./rig.js";

export class PuppetStageRenderer {
  constructor(canvas, baseUrl = "..", { preview = false } = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d", { alpha: true });
    this.baseUrl = baseUrl.replace(/\/+$/, "");
    this.preview = preview;
    this.renderScale = 1;
    this.sceneConfig = null;
    this.charConfig = null;
    this.samplePath = null;
    this.sampleProps = null;
    this.sampleMultiRig = null;
    this.images = {};
    this.cutBackgrounds = {};
    this.castConfigs = {};
    this.castImages = {};
    this.propImages = {};
    this.projectors = createWorldProjectors(1920, 1080);

    this.contactCanvas = document.createElement("canvas");
    this.contactCtx = this.contactCanvas.getContext("2d", { alpha: false });
    this.characterCanvas = document.createElement("canvas");
    this.characterCtx = this.characterCanvas.getContext("2d");
  }

  async loadScene(sceneRelPath) {
    const cleanScenePath = normalizeRelPath(sceneRelPath);
    const nextSceneConfig = await fetchJson(`${this.baseUrl}/${cleanScenePath}`, "Scene");
    const loaded = await loadSceneAssets(this.baseUrl, nextSceneConfig);

    const width = nextSceneConfig.width || 1920;
    const height = nextSceneConfig.height || 1080;
    this.renderScale = this.preview && nextSceneConfig.rendering ? Math.min(1, 960 / width) : 1;
    this.canvas.width = Math.round(width * this.renderScale);
    this.canvas.height = Math.round(height * this.renderScale);
    this.projectors = createWorldProjectors(width, height);

    this.sceneConfig = nextSceneConfig;
    this.images = loaded.images;
    this.cutBackgrounds = loaded.cutBackgrounds || {};
    this.charConfig = loaded.charConfig;
    this.castConfigs = loaded.castConfigs;
    this.castImages = loaded.castImages;
    this.propImages = loaded.propImages;

    if (loaded.mode === "multi_rig") {
      this.samplePath = null;
      // Scene props (cushions, tail-rope gags, ...) also work in multi_rig:
      // declarative tracks in screen space, drawn behind/front of the cast.
      this.sampleProps = createPropEvaluator(this.sceneConfig);
      this.sampleMultiRig = createMultiRigEvaluators(this.sceneConfig, this.castConfigs);
    } else {
      this.sampleMultiRig = null;
      this.samplePath = createPathEvaluator(this.sceneConfig, this.charConfig);
      this.sampleProps = createPropEvaluator(this.sceneConfig);
    }

    return this.getSceneMeta();
  }

  getSceneMeta() {
    if (!this.sceneConfig) return null;
    const fps = this.sceneConfig.fps || 30;
    const frameCount = this.sceneConfig.frameCount || 300;
    return {
      id: this.sceneConfig.id,
      title: this.sceneConfig.title,
      width: this.sceneConfig.width || 1920,
      height: this.sceneConfig.height || 1080,
      fps,
      frameCount,
      durationSec: frameCount / fps,
      qaFrames: this.sceneConfig.qaFrames || [1, frameCount],
      cuts: this.sceneConfig.cuts || [],
      audio: this.sceneConfig.audio || null,
      transcript: this.sceneConfig.transcript || null,
    };
  }

  evaluateCamera(t, R, pathState) {
    return evaluateSceneCamera(t, this.sceneConfig, this.projectors, R, pathState);
  }

  inspectFrameState(t) {
    if (this.sceneConfig?.mode === "multi_rig" && this.sampleMultiRig) {
      return inspectMultiRigFrame(t, this.sampleMultiRig, this.sceneConfig);
    }
    const fps = this.sceneConfig.fps || 30;
    const pathState = this.samplePath(t);
    const R = evaluateRig(t, this.sceneConfig, pathState, this.charConfig);
    const exprKey = getExpressionAtTime(t, fps, this.sceneConfig.expressions);
    const camState = this.evaluateCamera(t, R, pathState);
    return {
      view: pathState.view,
      fx: pathState.fx,
      scale: pathState.scale,
      expression: exprKey,
      zoom: camState.zoom,
    };
  }

  prepareActorCanvas(sceneCtx, finish, draft) {
    if (!finish) return sceneCtx;
    const samples = draft ? 1 : Math.max(1, Math.min(3, finish.supersample ?? 2));
    const layer = this.characterCanvas;
    if (layer.width !== this.canvas.width * samples || layer.height !== this.canvas.height * samples) {
      layer.width = this.canvas.width * samples;
      layer.height = this.canvas.height * samples;
    }
    const ctx = this.characterCtx;
    ctx.resetTransform();
    ctx.clearRect(0, 0, layer.width, layer.height);
    const m = sceneCtx.getTransform();
    ctx.setTransform(
      m.a * samples,
      m.b * samples,
      m.c * samples,
      m.d * samples,
      m.e * samples,
      m.f * samples,
    );
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    return ctx;
  }

  renderRiggedActor(
    sceneCtx,
    {
      charConfig,
      images,
      pathState,
      R,
      exprKey,
      faceState = null,
      showArcs,
      accessory = null,
      accessoryWindows = null,
      accessoryOptions = null,
      depth = "front",
      props = [],
      arcCount = 3,
      compOverride = null,
      t = 0,
    },
  ) {
    const { wx, wz } = this.projectors;
    const baseFootX = wx(0.02);
    const baseFootY = wz(charConfig.proportions?.floor_z ?? 1.85);
    const finish = this.sceneConfig.rendering || null;
    const comp = compOverride ?? this.sceneConfig.compositing ?? null;
    const draft = this.preview && Boolean(finish);
    const accessoryMode = getAccessoryMode(accessory);

    drawGroundShadow(sceneCtx, {
      pathState,
      R,
      projectors: this.projectors,
      baseFootX,
      baseFootY,
      comp,
      accessoryMode,
      depth,
    });

    const ctx = this.prepareActorCanvas(sceneCtx, finish, draft);
    ctx.save();
    ctx.translate(pathState.x, pathState.y);
    ctx.scale(pathState.fx * pathState.scale, pathState.scale);
    ctx.translate(-baseFootX, -baseFootY);

    drawRiggedBody(ctx, {
      charConfig,
      images,
      pathState,
      R,
      projectors: this.projectors,
      finish,
      draft,
      exprKey,
      faceState,
      showArcs,
      accessory,
      accessoryWindows,
      accessoryOptions,
      props,
      propImages: this.propImages,
      baseFootX,
      baseFootY,
      arcCount,
      t,
    });

    if (finish && comp) {
      applyActorLightingPass(ctx, {
        R,
        projectors: this.projectors,
        comp,
        accessoryMode,
        depth,
      });
    }
    ctx.restore();

    if (finish) {
      sceneCtx.save();
      sceneCtx.resetTransform();
      sceneCtx.filter = buildActorFilterString(finish, comp, depth);
      sceneCtx.drawImage(this.characterCanvas, 0, 0, this.canvas.width, this.canvas.height);
      sceneCtx.restore();
    }
  }

  renderPoseActor(ctx, a, t) {
    const ps = a.pathState, pose = a.poseState;
    const layers = pose.layers?.length ? pose.layers : [{ pose: pose.pose, alpha: 1, flip: pose.flip }];
    ctx.save();
    ctx.fillStyle = `rgba(120,60,40,${(this.sceneConfig.compositing?.bodyShadowAlpha ?? 0.38) * 0.74})`;
    ctx.beginPath();
    ctx.ellipse(ps.x, ps.y + 6, pose.height * ps.scale * 0.3, 16 * ps.scale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.translate(ps.x, ps.y + pose.bob * ps.scale);
    ctx.rotate(((pose.lean || 0) * Math.PI) / 180);
    for (const layer of layers) {
      const img = this.castImages[a.character]?.[layer.pose];
      if (!img || layer.alpha <= 0.01) continue;
      const h = pose.height * ps.scale;
      const w = h * (img.width / img.height);
      ctx.save();
      ctx.globalAlpha = layer.alpha;
      ctx.scale((layer.flip ?? 1) * (1 + pose.squash), 1 - pose.squash);
      ctx.drawImage(img, -w / 2, -h, w, h);
      ctx.restore();
    }
    ctx.restore();
  }

  renderMultiRigFrame(ctx, W, H, t) {
    const activeCut = resolveActiveCut(t, this.sceneConfig);
    const bgImg =
      (activeCut?.background && this.cutBackgrounds[activeCut.background]) ||
      this.images.__bg__;
    const comp = activeCut?.compositing ?? this.sceneConfig.compositing ?? null;
    const masks = activeCut
      ? (activeCut.occlusionMasks ?? activeCut.doorwayMasks ?? [])
      : (this.sceneConfig.occlusionMasks || this.sceneConfig.doorwayMasks || []);
    const weather = activeCut?.weather ?? this.sceneConfig.weather ?? null;
    const cam = evaluateCutCamera(t, activeCut, W, H);

    ctx.save();
    if (Math.abs(cam.zoom - 1) > 1e-4 || Math.abs(cam.focusX - W * 0.5) > 0.5 || Math.abs(cam.focusY - H * 0.5) > 0.5) {
      ctx.translate(W * 0.5, H * 0.5);
      ctx.scale(cam.zoom, cam.zoom);
      ctx.translate(-cam.focusX, -cam.focusY);
    }

    ctx.drawImage(bgImg, 0, 0, W, H);

    const props = this.sampleProps ? this.sampleProps(t) : [];
    const drawPropLayer = (layer) => {
      for (const p of props) {
        if (!p.visible || p.layer !== layer) continue;
        drawPropShadow(ctx, p, this.projectors.PPU);
        drawProp(ctx, p, this.projectors.PPU, this.propImages[p.id]);
      }
    };
    drawPropLayer("behind");

    const actors = this.sampleMultiRig(t);
    const drawDepth = (depthName) => {
      const list = actors
        .filter((a) => a.depth === depthName)
        .sort((a, b) => a.pathState.y - b.pathState.y);
      for (const a of list) {
        if (a.poseState) {
          if ((a.poseState.modularAlpha ?? 0) > 0.01) {
            ctx.save();
            ctx.globalAlpha = a.poseState.modularAlpha;
            this.renderRiggedActor(ctx, {
              charConfig: a.charConfig, images: this.castImages[a.character],
              pathState: a.pathState, R: a.rig, exprKey: a.exprKey,
              faceState: a.faceState || null, showArcs: a.showArcs,
              accessory: a.accessory, accessoryWindows: a.accessoryWindows,
              accessoryOptions: a.accessoryOptions, depth: a.depth,
              arcCount: 2, compOverride: comp, t,
            });
            ctx.restore();
          }
          if (a.poseState.layers?.length) this.renderPoseActor(ctx, a, t);
          continue;
        }
        this.renderRiggedActor(ctx, {
          charConfig: a.charConfig,
          images: this.castImages[a.character],
          pathState: a.pathState,
          R: a.rig,
          exprKey: a.exprKey,
          faceState: a.faceState || null,
          showArcs: a.showArcs,
          accessory: a.accessory,
          accessoryWindows: a.accessoryWindows,
          accessoryOptions: a.accessoryOptions,
          depth: a.depth,
          arcCount: 2,
          compOverride: comp,
          t,
        });
      }
    };

    drawDepth("mid");
    drawOcclusionMasks(ctx, bgImg, W, H, masks);
    drawDepth("front");
    drawPropLayer("front");
    drawRainWeather(ctx, W, H, t, weather);
    drawSceneAtmosphere(ctx, W, H, comp);
    ctx.restore();
  }

  renderSingleRigFrame(ctx, W, H, t) {
    if (!this.charConfig) return;
    const fps = this.sceneConfig.fps || 30;
    const { PPU, wx, wz } = this.projectors;
    const baseFootX = wx(0.02);
    const baseFootY = wz(this.charConfig.proportions?.floor_z ?? 1.85);

    const pathState = this.samplePath(t);
    const R = evaluateRig(t, this.sceneConfig, pathState, this.charConfig);
    const exprKey = getExpressionAtTime(t, fps, this.sceneConfig.expressions);
    const showArcs = showMotionArcsAtTime(t, fps, this.sceneConfig.motionArcs);
    const cam = this.evaluateCamera(t, R, pathState);

    ctx.save();
    ctx.translate(W * 0.5 + cam.driftX, H * 0.5 + cam.driftY);
    ctx.scale(cam.zoom, cam.zoom);
    ctx.translate(-cam.targetX, -cam.targetY);

    // 1. Backdrop + Bokeh Blur
    const bgX0 = wx(-8.0);
    const bgY0 = wz(9.0);
    const bgW = wx(8.0) - bgX0;
    const bgH = wz(0.0) - bgY0;
    ctx.save();
    if (cam.blurPx > 0.05) ctx.filter = `blur(${cam.blurPx.toFixed(2)}px)`;
    ctx.drawImage(this.images.__bg__, bgX0, bgY0, bgW, bgH);
    ctx.filter = "none";
    ctx.restore();

    drawSunBeams(ctx, this.sceneConfig.sunBeams, this.projectors);

    // 2. Props behind character + held prop floor shadow
    const props = this.sampleProps
      ? this.sampleProps(t, { rig: R, pathState, wx, wz, baseFootX, baseFootY })
      : [];
    const drawPropLayer = (layer) => {
      for (const p of props) {
        if (!p.visible || p.layer !== layer) continue;
        drawPropShadow(ctx, p, PPU);
        drawProp(ctx, p, PPU, this.propImages[p.id]);
      }
    };
    drawPropLayer("behind");
    for (const p of props) {
      if (p.layer === "hold" && R.propStates?.[p.id]) drawPropShadow(ctx, p, PPU);
    }

    // 3. Rigged character + held props + contact shadow
    this.renderRiggedActor(ctx, {
      charConfig: this.charConfig,
      images: this.images,
      pathState,
      R,
      exprKey,
      showArcs,
      props,
      arcCount: 3,
    });

    // 4. Foreground props
    drawPropLayer("front");
    ctx.restore();
  }

  renderFrame(t) {
    if (!this.sceneConfig) return;
    const ctx = this.ctx;
    const W = this.sceneConfig.width || 1920;
    const H = this.sceneConfig.height || 1080;

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.setTransform(this.renderScale, 0, 0, this.renderScale, 0, 0);
    ctx.clearRect(0, 0, W, H);

    if (this.sceneConfig.mode === "multi_rig" && this.sampleMultiRig) {
      this.renderMultiRigFrame(ctx, W, H, t);
    } else {
      this.renderSingleRigFrame(ctx, W, H, t);
    }
    drawLightning(ctx, W, H, t, this.sceneConfig.lightning);
  }

  getFrameDataUrl(t) {
    this.renderFrame(t);
    return this.canvas.toDataURL("image/png");
  }

  buildContactSheet(frames, cols = 4) {
    const fps = this.sceneConfig?.fps || 30;
    const W = this.canvas.width;
    const H = this.canvas.height;
    const rows = Math.ceil(frames.length / cols);
    const isPortrait = H > W;
    const cellW = isPortrait ? Math.round(440 * (W / H)) : 480;
    const cellH = isPortrait ? 440 : Math.round(480 * (H / W));

    this.contactCanvas.width = cols * cellW;
    this.contactCanvas.height = rows * cellH;
    this.contactCtx.fillStyle = "#141418";
    this.contactCtx.fillRect(0, 0, this.contactCanvas.width, this.contactCanvas.height);
    this.contactCtx.imageSmoothingEnabled = true;
    this.contactCtx.imageSmoothingQuality = "high";

    frames.forEach((f, idx) => {
      const t = (f - 1) / fps;
      this.renderFrame(t);
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const dx = col * cellW;
      const dy = row * cellH;
      this.contactCtx.drawImage(this.canvas, 0, 0, W, H, dx, dy, cellW, cellH);

      this.contactCtx.fillStyle = "rgba(18, 22, 30, 0.78)";
      this.contactCtx.fillRect(dx + 10, dy + 10, 126, 28);
      this.contactCtx.fillStyle = "#fff";
      this.contactCtx.font = "bold 16px system-ui, sans-serif";
      this.contactCtx.fillText(`f${String(f).padStart(3, "0")} (${t.toFixed(2)}s)`, dx + 18, dy + 30);
    });

    return this.contactCanvas.toDataURL("image/png");
  }
}
