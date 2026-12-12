export const DEG = Math.PI / 180;

export function clamp01(x) {
  return x <= 0 ? 0 : x >= 1 ? 1 : x;
}

export function smoothstep(e0, e1, x) {
  if (e1 <= e0) return x >= e1 ? 1 : 0;
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
}

/** C2-continuous quintic easing (zero acceleration snap at boundaries). */
export function smootherstep(e0, e1, x) {
  if (e1 <= e0) return x >= e1 ? 1 : 0;
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * t * (t * (t * 6 - 15) + 10);
}

export function plateauC2(a, b, c, d, x) {
  return smootherstep(a, b, x) * (1 - smootherstep(c, d, x));
}

export function easeInOutCubic(x) {
  const t = clamp01(x);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export function mix(a, b, t) {
  return a + (b - a) * t;
}

// Monotone cubic Hermite interpolation: pass through waypoints without braking
// at every key, and keep pauses/extrema free of overshoot.
export function sampleSmoothTrack(keys, index, key, t, fallback = 0) {
  const value = (i) => keys[i][key] ?? fallback;
  if (value(index) === value(index + 1)) return value(index);
  const slope = (i) => (value(i + 1) - value(i)) / (keys[i + 1].t - keys[i].t);
  const tangent = (i) => {
    if (i === 0 || i === keys.length - 1) return 0;
    const left = slope(i - 1), right = slope(i);
    if (left * right <= 0) return 0;
    const h0 = keys[i].t - keys[i - 1].t, h1 = keys[i + 1].t - keys[i].t;
    return 3 * (h0 + h1) / ((2 * h1 + h0) / left + (h1 + 2 * h0) / right);
  };
  const dt = keys[index + 1].t - keys[index].t;
  if (dt <= 0) return value(index + 1);
  const u = clamp01((t - keys[index].t) / dt), u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * value(index) + (u3 - 2 * u2 + u) * dt * tangent(index)
    + (-2 * u3 + 3 * u2) * value(index + 1) + (u3 - u2) * dt * tangent(index + 1);
}

export function matMul(A, B) {
  return {
    a: A.a * B.a + A.c * B.b,
    b: A.b * B.a + A.d * B.b,
    c: A.a * B.c + A.c * B.d,
    d: A.b * B.c + A.d * B.d,
    tx: A.a * B.tx + A.c * B.ty + A.tx,
    ty: A.b * B.tx + A.d * B.ty + A.ty,
  };
}

export function matTransform(M, x, z) {
  return [M.a * x + M.c * z + M.tx, M.b * x + M.d * z + M.ty];
}

export function makeBoneLocalMat(pivotX, pivotZ, angleRad, dx = 0, dz = 0, sx = 1, sz = 1) {
  const ca = Math.cos(angleRad);
  const sa = Math.sin(angleRad);
  const a = ca * sx;
  const c = sa * sz;
  const b = -sa * sx;
  const d = ca * sz;
  const tx = pivotX + dx - (a * pivotX + c * pivotZ);
  const ty = pivotZ + dz - (b * pivotX + d * pivotZ);
  return { a, b, c, d, tx, ty };
}
