// Replicates the procedural fur micro-bump from Cupi_Tekstur.blend
// (Texture Coordinate Generated -> Mapping -> Noise Texture -> Bump)
// in bind-space so it stays attached through skinning & morphs without UV seams.
import {FrontSide, Vector3} from "three";

const NOISE_GLSL = /* glsl */`
float furHash3(vec3 p){
  p = fract(p * 0.1031);
  p += dot(p, p.zyx + 31.32);
  return fract((p.x + p.y) * p.z);
}
float furValueNoise(vec3 p){
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  float n000 = furHash3(i + vec3(0.0,0.0,0.0));
  float n100 = furHash3(i + vec3(1.0,0.0,0.0));
  float n010 = furHash3(i + vec3(0.0,1.0,0.0));
  float n110 = furHash3(i + vec3(1.0,1.0,0.0));
  float n001 = furHash3(i + vec3(0.0,0.0,1.0));
  float n101 = furHash3(i + vec3(1.0,0.0,1.0));
  float n011 = furHash3(i + vec3(0.0,1.0,1.0));
  float n111 = furHash3(i + vec3(1.0,1.0,1.0));
  return mix(
    mix(mix(n000, n100, f.x), mix(n010, n110, f.x), f.y),
    mix(mix(n001, n101, f.x), mix(n011, n111, f.x), f.y),
    f.z
  );
}
float furFbm(vec3 p, float roughness){
  float sum = 0.0;
  float amp = 1.0;
  float norm = 0.0;
  for(int i = 0; i < 3; i++){
    sum += amp * furValueNoise(p);
    norm += amp;
    p *= 2.02;
    amp *= roughness;
  }
  return sum / norm;
}
`;

export function applyCupiTeksturFur(actor, furMeta){
  const shaders = furMeta?.furShaders;
  if(!shaders) return () => {};
  const created = [];
  const swaps = [];
  actor.scene.traverse(obj => {
    if(!obj.isMesh || !obj.material) return;
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    let changed = false;
    const next = mats.map(mat => {
      const cfg = shaders[mat?.name];
      if(!cfg) return mat;
      changed = true;
      const cloned = mat.clone();
      created.push(cloned);
      // SM_Tubuh menyatu is a closed manifold shell; culling backfaces prevents
      // tucked crease triangles from sparking white under sheen + rim light.
      if(obj.isSkinnedMesh && obj.name.startsWith("SM_Tubuh")){
        cloned.side = FrontSide;
      }
      // Convert Blender Mapping scale (X, Y, Z) to glTF Y-up (X, Z, Y)
      const [sx, sy, sz] = cfg.mappingScale ?? [1, 1, 1];
      const mapScale = new Vector3(sx, sz, sy).multiplyScalar(cfg.noiseScale ?? 120);
      if(!obj.geometry.boundingBox) obj.geometry.computeBoundingBox();
      const bb = obj.geometry.boundingBox;
      const bMin = bb.min.clone();
      const bSize = bb.max.clone().sub(bb.min);
      bSize.x = Math.max(bSize.x, 1e-4);
      bSize.y = Math.max(bSize.y, 1e-4);
      bSize.z = Math.max(bSize.z, 1e-4);
      const bumpStrength = cfg.bumpStrength ?? 0.25;
      // Scale distance softly for screen-space derivatives so micro-grain reads naturally at 720p
      const bumpDist = (cfg.bumpDistance ?? 0.005) * 0.48;
      const noiseRough = cfg.noiseRoughness ?? 0.5;
      const cacheKey = `cupi-tekstur-fur-v1-${mat.name}`;
      cloned.customProgramCacheKey = () => cacheKey;
      cloned.onBeforeCompile = shader => {
        shader.uniforms.uFurMin = {value: bMin};
        shader.uniforms.uFurSize = {value: bSize};
        shader.uniforms.uFurScale = {value: mapScale};
        shader.uniforms.uFurRough = {value: noiseRough};
        shader.uniforms.uFurStrength = {value: bumpStrength};
        shader.uniforms.uFurDist = {value: bumpDist};
        shader.vertexShader =
          "uniform vec3 uFurMin;\nuniform vec3 uFurSize;\nvarying vec3 vFurGen;\n" +
          shader.vertexShader.replace(
            "#include <begin_vertex>",
            `#include <begin_vertex>
            vFurGen = (position - uFurMin) / uFurSize;`
          );
        shader.fragmentShader =
          "uniform vec3 uFurScale;\nuniform float uFurRough;\nuniform float uFurStrength;\nuniform float uFurDist;\nvarying vec3 vFurGen;\n" +
          NOISE_GLSL +
          shader.fragmentShader.replace(
            "#include <normal_fragment_maps>",
            `#include <normal_fragment_maps>
            {
              float furH = furFbm(vFurGen * uFurScale, uFurRough);
              vec3 vSigmaX = dFdx(vViewPosition);
              vec3 vSigmaY = dFdy(vViewPosition);
              vec3 vN = normal;
              vec3 r1 = cross(vSigmaY, vN);
              vec3 r2 = cross(vN, vSigmaX);
              float fDet = dot(vSigmaX, r1);
              float detAbs = abs(fDet);
              if(detAbs > 1e-6){
                float dHdx = dFdx(furH) * uFurDist;
                float dHdy = dFdy(furH) * uFurDist;
                vec3 vGrad = sign(fDet) * (dHdx * r1 + dHdy * r2) / detAbs;
                // Clamp gradient on grazing silhouettes/creases so sheen never sparks white
                float gLen = length(vGrad);
                if(gLen > 0.18) vGrad *= (0.18 / gLen);
                vec3 bumped = normalize(vN - vGrad * uFurStrength);
                if(dot(bumped, vN) < 0.5) bumped = vN;
                normal = bumped;
              }
            }`
          );
      };
      cloned.needsUpdate = true;
      return cloned;
    });
    if(changed){
      swaps.push([obj, obj.material]);
      obj.material = Array.isArray(obj.material) ? next : next[0];
    }
  });
  return () => {
    for(const [obj, orig] of swaps) obj.material = orig;
    for(const m of created) m.dispose();
  };
}
