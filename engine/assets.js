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
    Object.entries(config.sprites || {}).map(async ([key, meta]) => [
      key,
      await loadImage(`${baseUrl}/${dir}/${normalizeRelPath(meta.file)}`),
    ]),
  );
  return {
    config,
    images: Object.fromEntries(spriteEntries),
  };
}

export async function loadSceneAssets(baseUrl, sceneConfig) {
  const bgImg = await loadImage(`${baseUrl}/${normalizeRelPath(sceneConfig.background)}`);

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

    await Promise.all([
      ...uniqueCharPaths.map(async (rawPath) => {
        const pack = await loadCharacterPack(baseUrl, rawPath);
        castConfigs[rawPath] = pack.config;
        castImages[rawPath] = pack.images;
      }),
      ...uniqueCutBgs.map(async (rawBg) => {
        cutBackgrounds[rawBg] = await loadImage(`${baseUrl}/${normalizeRelPath(rawBg)}`);
      }),
    ]);

    return {
      mode: "multi_rig",
      images: { __bg__: bgImg },
      cutBackgrounds,
      castConfigs,
      castImages,
      charConfig: null,
      propImages: {},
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
