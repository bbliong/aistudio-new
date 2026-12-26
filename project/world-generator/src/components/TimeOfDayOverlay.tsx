import React from 'react';
import {
  ComputedTimeOfDayEffect,
  NIGHT_FIREFLIES,
  NIGHT_STARS,
} from '../studio/timeOfDay';

interface TimeOfDayOverlayProps {
  effect: ComputedTimeOfDayEffect;
  /** True when the underlying 2D background plate pixels already underwent real sky/window replacement & relighting */
  skyReplaced?: boolean;
}

/**
 * Pure GPU-composited atmospheric overlay for Pagi / Siang / Sore / Malam.
 * Renders multiply sky/wall cohesion tint, directional sunbeams, cozy indoor lamp pools,
 * and outdoor foreground fireflies (plus fallback moon/stars if sky replacement is unavailable).
 */
export const TimeOfDayOverlay: React.FC<TimeOfDayOverlayProps> = ({
  effect,
  skyReplaced = false,
}) => {
  const [sbR, sbG, sbB] = effect.sunbeamColorRgb;
  const [sbOx, sbOy] = effect.sunbeamOriginNorm;
  const [lpR, lpG, lpB] = effect.lampColorRgb;
  const [lpX, lpY] = effect.lampPrimaryNorm;
  const [lp2X, lp2Y] = effect.lampSecondaryNorm;
  const [moonX, moonY] = effect.moonCenterNorm;

  const isIndoorNightReplaced = skyReplaced && effect.id === 'night' && !effect.isOutdoor;
  const effectiveMultiplyOpacity = skyReplaced
    ? effect.multiplyOpacity * 0.22
    : effect.multiplyOpacity;
  const effectiveHorizonOpacity = isIndoorNightReplaced
    ? effect.horizonOpacity * 0.12
    : skyReplaced
      ? effect.horizonOpacity * 0.35
      : effect.horizonOpacity;
  const effectiveSunbeamOpacity = isIndoorNightReplaced
    ? 0
    : skyReplaced
      ? effect.sunbeamOpacity * 0.65
      : effect.sunbeamOpacity;
  const effectiveLampPrimaryOpacity = isIndoorNightReplaced
    ? effect.lampGlowOpacity * 0.24
    : effect.lampGlowOpacity * 0.78;
  const effectiveLampSecondaryOpacity = isIndoorNightReplaced
    ? effect.lampGlowOpacity * 0.16
    : effect.lampGlowOpacity * 0.48;
  const lampPrimaryY = isIndoorNightReplaced ? 0.64 : lpY;
  const showFallbackMoon = !skyReplaced && effect.moonOpacity > 0.01;
  const showFallbackStars = !skyReplaced && effect.starsOpacity > 0.01;
  const showFireflies = effect.firefliesOpacity > 0.01;

  return (
    <>
      {/* Multiply sky/shadow relighting gradient */}
      {effectiveMultiplyOpacity > 0.002 && (
        <div
          aria-hidden="true"
          data-testid="tod-multiply-layer"
          style={{
            backgroundImage: effect.multiplyGradientCss,
            mixBlendMode: 'multiply',
            opacity: effectiveMultiplyOpacity,
          }}
          className="absolute inset-0 pointer-events-none transition-opacity duration-300"
        />
      )}

      {/* Horizon / ambient sky wash */}
      {effectiveHorizonOpacity > 0.002 && (
        <div
          aria-hidden="true"
          style={{
            backgroundImage: effect.horizonGradientCss,
            mixBlendMode: effect.horizonBlendMode,
            opacity: effectiveHorizonOpacity,
          }}
          className="absolute inset-0 pointer-events-none transition-opacity duration-300"
        />
      )}

      {/* Soft directional sunbeams / moonlight glow */}
      {effectiveSunbeamOpacity > 0.002 && (
        <div
          aria-hidden="true"
          style={{
            backgroundImage: `radial-gradient(ellipse 88% 76% at ${Math.round(sbOx * 100)}% ${Math.round(sbOy * 100)}%, rgba(${sbR}, ${sbG}, ${sbB}, 0.85) 0%, rgba(${sbR}, ${sbG}, ${sbB}, 0.28) 42%, rgba(${sbR}, ${sbG}, ${sbB}, 0) 78%)`,
            mixBlendMode: 'screen',
            opacity: effectiveSunbeamOpacity,
          }}
          className="absolute inset-0 pointer-events-none transition-opacity duration-300"
        />
      )}

      {/* Cozy warm practical lamp pools (indoor night & late afternoon) */}
      {effect.lampGlowOpacity > 0.002 && (
        <>
          <div
            aria-hidden="true"
            data-testid="tod-lamp-glow"
            style={{
              backgroundImage: `radial-gradient(ellipse 68% 54% at ${Math.round(lpX * 100)}% ${Math.round(lampPrimaryY * 100)}%, rgba(${lpR}, ${lpG}, ${lpB}, 0.78) 0%, rgba(${lpR}, ${lpG}, ${lpB}, 0.30) 38%, rgba(${lpR}, ${lpG}, ${lpB}, 0.07) 70%, rgba(${lpR}, ${lpG}, ${lpB}, 0) 100%)`,
              mixBlendMode: isIndoorNightReplaced ? 'soft-light' : 'screen',
              opacity: effectiveLampPrimaryOpacity,
            }}
            className="absolute inset-0 pointer-events-none transition-opacity duration-300"
          />
          <div
            aria-hidden="true"
            style={{
              backgroundImage: `radial-gradient(ellipse 36% 36% at ${Math.round(lp2X * 100)}% ${Math.round(lp2Y * 100)}%, rgba(${lpR}, ${lpG}, ${lpB}, 0.60) 0%, rgba(${lpR}, ${lpG}, ${lpB}, 0.14) 50%, rgba(${lpR}, ${lpG}, ${lpB}, 0) 100%)`,
              mixBlendMode: isIndoorNightReplaced ? 'soft-light' : 'screen',
              opacity: effectiveLampSecondaryOpacity,
            }}
            className="absolute inset-0 pointer-events-none transition-opacity duration-300"
          />
        </>
      )}

      {/* Outdoor night celestial / foreground fireflies layer */}
      {(showFallbackMoon || showFallbackStars || showFireflies) && (
        <svg
          aria-hidden="true"
          data-testid="tod-night-sky-svg"
          viewBox="0 0 1600 900"
          preserveAspectRatio="xMidYMid slice"
          className="absolute inset-0 w-full h-full pointer-events-none"
        >
          <defs>
            <radialGradient id="todMoonHalo" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#FFF5C8" stopOpacity="0.62" />
              <stop offset="45%" stopColor="#B6D4FF" stopOpacity="0.24" />
              <stop offset="100%" stopColor="#8CB2FF" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="todFireflyGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#FFF4BA" stopOpacity="0.96" />
              <stop offset="45%" stopColor="#FFDA7A" stopOpacity="0.42" />
              <stop offset="100%" stopColor="#FFD066" stopOpacity="0" />
            </radialGradient>
            <mask id="todCrescentMask">
              <rect x="0" y="0" width="1600" height="900" fill="black" />
              <circle cx={moonX * 1600} cy={moonY * 900} r="42" fill="white" />
              <circle cx={moonX * 1600 + 17} cy={moonY * 900 - 8} r="35" fill="black" />
            </mask>
          </defs>

          {/* Fallback stars (only when sky pixels weren't replaced directly) */}
          {showFallbackStars && (
            <g opacity={effect.starsOpacity}>
              {NIGHT_STARS.map((star, idx) => {
                const cx = star.xNorm * 1600;
                const cy = star.yNorm * 900;
                const r = star.radiusPx * 1.35;
                return (
                  <g key={idx} opacity={star.opacity}>
                    <circle cx={cx} cy={cy} r={r} fill={star.color} />
                    {star.sparkle && (
                      <path
                        d={`M ${cx - r * 3.1} ${cy} L ${cx + r * 3.1} ${cy} M ${cx} ${cy - r * 3.1} L ${cx} ${cy + r * 3.1}`}
                        stroke={star.color}
                        strokeWidth={1.3}
                        strokeLinecap="round"
                      />
                    )}
                  </g>
                );
              })}
            </g>
          )}

          {/* Fallback crescent moon */}
          {showFallbackMoon && (
            <g opacity={effect.moonOpacity}>
              <circle
                cx={moonX * 1600}
                cy={moonY * 900}
                r="165"
                fill="url(#todMoonHalo)"
              />
              <rect
                x={moonX * 1600 - 50}
                y={moonY * 900 - 50}
                width="100"
                height="100"
                fill="#FFF4C8"
                mask="url(#todCrescentMask)"
              />
            </g>
          )}

          {/* Warm golden fireflies / night lantern sparkles */}
          {showFireflies && (
            <g opacity={effect.firefliesOpacity}>
              {NIGHT_FIREFLIES.map((ff, idx) => {
                const cx = ff.xNorm * 1600;
                const cy = ff.yNorm * 900;
                const r = ff.radiusPx * 4.4;
                return (
                  <circle
                    key={idx}
                    cx={cx}
                    cy={cy}
                    r={r}
                    fill="url(#todFireflyGlow)"
                    opacity={ff.opacity}
                  />
                );
              })}
            </g>
          )}
        </svg>
      )}
    </>
  );
};
