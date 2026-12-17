"""blender -b --factory-startup --python-exit-code 1 -P blender/tools/naoki_showcase/build.py"""

import json
import sys

sys.dont_write_bytecode = True
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from asset import Asset, NAOKI
from retarget import animate
import model

asset = Asset(model.skeleton())
model.body(asset)
model.head(asset)
animate(asset)
asset.write()

meta = dict(
    id="naoki_showcase",
    characterId="naoki",
    title="Naoki · 71 Aksi + 5 Ekstrem",
    rigType="naoki_human",
    defaultScene="intro_clip",
    scale=0.68,
    glb="/shared/characters/naoki/naoki_showcase.glb",
    outlineColor=[0.39, 0.20, 0.14],
    fps=24,
    frameCount=192,
    duration=8,
    defaultClip="AN_Naoki_Expressive_192f",
    mouthShapes=list(model.MOUTH),
    handShapes=["Kepal", "Buka", "Tunjuk", "Genggam"],
    fingerRig="v2-megar",
    fingerPresets=["Santai", "Terbuka", "Melambai", "Menunjuk", "Mengepal", "Menggenggam"],
    npr=dict(cameraLensMm=150, steppedFps=0, outlinePx=1.5, eyebrowOutline=False),
)
(NAOKI / "naoki_showcase_meta.json").write_text(json.dumps(meta, ensure_ascii=False, indent=2) + "\n")
