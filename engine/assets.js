import { colorizeBackground } from "./background_palette.js";

/**
 * Modular asset and character-pack loader for Puppet Studio 2D.
 * Handles both single-rig scenes and multi-character (`mode: "multi_rig"`) scenes.
 */

export function normalizeRelPath(relPath) {
  return String(relPath || "").replace(/^\/+/, "");
}

export function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Gagal memuat aset: ${src}`));
    img.src = src;
  });
}

export async function fetchJson(url, errorLabel = "JSON") {
  const resp = await fetch(url);
  if (!resp.ok) {
    throw new Error(`${errorLabel} tidak ditemukan: ${url}`);
  }
  return resp.json();
}

export async function loadCharacterPack(baseUrl, charRelPath) {
  const cleanCharPath = normalizeRelPath(charRelPath);
  const config = await fetchJson(`${baseUrl}/${cleanCharPath}`, "Character pack");
  const dir = cleanCharPath.split("/").slice(0, -1).join("/");
  const spriteEntries = await Promise.all(
    Object.entries(config.sprites || {}).map(async ([key, meta]) => {
      const image = await loadImage(`${baseUrl}/${dir}/${normalizeRelPath(meta.file)}`);
      if (!meta.region) return [key, image];
      const [x, y, width, height] = meta.region;
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (meta.maskEllipses) {
        ctx.beginPath();
        for (const [cx, cy, rx, ry, angle = 0] of meta.maskEllipses) {
          ctx.moveTo(cx + rx * Math.cos(angle), cy + rx * Math.sin(angle));
          ctx.ellipse(cx, cy, rx, ry, angle, 0, Math.PI * 2);
        }
        ctx.clip();
      }
      ctx.drawImage(image, x, y, width, height, 0, 0, width, height);
      return [key, canvas];
    }),
  );
  return {
    config,
    images: Object.fromEntries(spriteEntries),
  };
}

export async function loadSceneAssets(baseUrl, sceneConfig) {
  const palette = sceneConfig.backgroundPalette
    ? fetchJson(`${baseUrl}/${normalizeRelPath(sceneConfig.backgroundPalette)}`, "Palet background")
    : null;
  async function loadBackground(path) {
    const cleanPath = normalizeRelPath(path);
    const [image, colors] = await Promise.all([loadImage(`${baseUrl}/${cleanPath}`), palette]);
    return colors?.source === cleanPath ? colorizeBackground(image, colors.swatches) : image;
  }
  const bgImg = await loadBackground(sceneConfig.background);

  if (sceneConfig.mode === "multi_rig") {
    const uniqueCharPaths = [
      ...new Set((sceneConfig.actors ?? []).map((a) => a.character).filter(Boolean)),
    ];
    const uniqueCutBgs = [
      ...new Set(
        (sceneConfig.cuts ?? [])
          .map((c) => c.background)
          .filter((p) => p && p !== sceneConfig.background),
      ),
    ];
    const castConfigs = {};
    const castImages = {};
    const cutBackgrounds = { [sceneConfig.background]: bgImg };

    const propImages = {};
    await Promise.all([
      ...(sceneConfig.props ?? [])
        .filter((p) => (p.kind ?? "image") === "image" && p.file)
        .map(async (p) => { propImages[p.id] = await loadImage(`${baseUrl}/${normalizeRelPath(p.file)}`); }),
      ...uniqueCharPaths.map(async (rawPath) => {
        const pack = await loadCharacterPack(baseUrl, rawPath);
        castConfigs[rawPath] = pack.config;
        castImages[rawPath] = pack.images;
      }),
      ...uniqueCutBgs.map(async (rawBg) => {
        cutBackgrounds[rawBg] = await loadBackground(rawBg);
      }),
    ]);

    return {
      mode: "multi_rig",
      images: { __bg__: bgImg },
      cutBackgrounds,
      castConfigs,
      castImages,
      charConfig: null,
      propImages,
    };
  }

  const charPack = await loadCharacterPack(baseUrl, sceneConfig.character);
  const propEntries = await Promise.all(
    (sceneConfig.props ?? [])
      .filter((p) => (p.kind ?? "image") === "image" && p.file)
      .map(async (p) => [p.id, await loadImage(`${baseUrl}/${normalizeRelPath(p.file)}`)]),
  );

  return {
    mode: "single_rig",
    images: { __bg__: bgImg, ...charPack.images },
    charConfig: charPack.config,
    castConfigs: {},
    castImages: {},
    propImages: Object.fromEntries(propEntries),
  };
}
