import React, {useCallback, useRef, useState} from 'react';
import {Flame, Flashlight, Lightbulb} from 'lucide-react';
import {
  clampLightValue,
  computeSpotlightConeGeometry,
  hexToRgbTuple,
  StageLightItem,
  StageLightsSettings,
} from '../studio/stageLights';

interface StageLightsOverlayProps {
  settings: StageLightsSettings;
  /** Hide interactive drag handles during video capture or when user hides UI handles */
  hideHandles?: boolean;
  onSelectLight: (lightId: string) => void;
  onMoveLight: (lightId: string, xNorm: number, yNorm: number) => void;
}

/**
 * Renders both the real-time atmospheric 2D illumination (ambient bulb pools,
 * cozy lantern halos, and directional spotlight cones) AND the interactive
 * pointer-draggable lamp handles right on the Halo Stage viewport.
 */
export const StageLightsOverlay: React.FC<StageLightsOverlayProps> = ({
  settings,
  hideHandles = false,
  onSelectLight,
  onMoveLight,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const dragPointerIdRef = useRef<number | null>(null);

  const updateFromPointer = useCallback(
    (lightId: string, clientX: number, clientY: number) => {
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 1 || rect.height <= 1) return;
      const xNorm = (clientX - rect.left) / rect.width;
      const yNorm = (clientY - rect.top) / rect.height;
      onMoveLight(lightId, xNorm, yNorm);
    },
    [onMoveLight],
  );

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLButtonElement>, light: StageLightItem) => {
      e.stopPropagation();
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      dragPointerIdRef.current = e.pointerId;
      setDraggingId(light.id);
      onSelectLight(light.id);
      updateFromPointer(light.id, e.clientX, e.clientY);
    },
    [onSelectLight, updateFromPointer],
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLButtonElement>, lightId: string) => {
      if (draggingId !== lightId || dragPointerIdRef.current !== e.pointerId) return;
      e.stopPropagation();
      updateFromPointer(lightId, e.clientX, e.clientY);
    },
    [draggingId, updateFromPointer],
  );

  const handlePointerEnd = useCallback(
    (e: React.PointerEvent<HTMLButtonElement>, lightId: string) => {
      if (draggingId !== lightId) return;
      e.stopPropagation();
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
      dragPointerIdRef.current = null;
      setDraggingId(null);
    },
    [draggingId],
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLButtonElement>, light: StageLightItem) => {
      const step = e.shiftKey ? 0.05 : 0.02;
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        e.stopPropagation();
        onMoveLight(light.id, light.xNorm - step, light.yNorm);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        e.stopPropagation();
        onMoveLight(light.id, light.xNorm + step, light.yNorm);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        e.stopPropagation();
        onMoveLight(light.id, light.xNorm, light.yNorm - step);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        e.stopPropagation();
        onMoveLight(light.id, light.xNorm, light.yNorm + step);
      }
    },
    [onMoveLight],
  );

  if (!settings.enabled || settings.lights.length === 0) {
    return null;
  }

  const activeLights = settings.lights.filter((l) => l.enabled && l.intensity > 0.01);
  const showInteractiveHandles = settings.showHandles && !hideHandles;

  return (
    <div
      ref={containerRef}
      data-testid="stage-lights-overlay"
      className="absolute inset-0 pointer-events-none overflow-hidden"
    >
      {/* 1. Real-time 2D atmospheric illumination layers (ambient bulb, lantern halo, spotlight cone) */}
      {activeLights.map((light) => {
        const [r, g, b] = hexToRgbTuple(light.colorHex);
        const inten = clampLightValue(light.intensity, 0, 1.5);
        const xPct = `${(light.xNorm * 100).toFixed(2)}%`;
        const yPct = `${(light.yNorm * 100).toFixed(2)}%`;
        const radPct = Math.round(clampLightValue(light.radius, 0.18, 0.85) * 118);

        if (light.type === 'spotlight') {
          const cone = computeSpotlightConeGeometry(light, 1600, 900);
          const gradId = `stage-spot-grad-${light.id.replace(/[^a-zA-Z0-9_-]/g, '')}`;
          const bxPct = `${((cone.ox + (cone.tx - cone.ox) * 0.56) / 1600) * 100}%`;
          const byPct = `${((cone.oy + (cone.ty - cone.oy) * 0.56) / 900) * 100}%`;
          const bounceW = Math.round((cone.halfSpreadPx / 1600) * 190);
          const bounceH = Math.round((cone.halfSpreadPx / 900) * 170);

          return (
            <React.Fragment key={`glow_${light.id}`}>
              <svg
                aria-hidden="true"
                viewBox="0 0 1600 900"
                preserveAspectRatio="none"
                className="absolute inset-0 w-full h-full pointer-events-none"
                style={{mixBlendMode: 'screen'}}
              >
                <defs>
                  <linearGradient
                    id={gradId}
                    gradientUnits="userSpaceOnUse"
                    x1={cone.ox}
                    y1={cone.oy}
                    x2={cone.tx}
                    y2={cone.ty}
                  >
                    <stop
                      offset="0%"
                      stopColor={`rgb(${r},${g},${b})`}
                      stopOpacity={Math.min(0.84, 0.6 * inten)}
                    />
                    <stop
                      offset="40%"
                      stopColor={`rgb(${r},${g},${b})`}
                      stopOpacity={Math.min(0.42, 0.26 * inten)}
                    />
                    <stop
                      offset="78%"
                      stopColor={`rgb(${r},${g},${b})`}
                      stopOpacity={Math.min(0.16, 0.09 * inten)}
                    />
                    <stop offset="100%" stopColor={`rgb(${r},${g},${b})`} stopOpacity={0} />
                  </linearGradient>
                  <filter id={`${gradId}-blur`} x="-25%" y="-25%" width="150%" height="150%">
                    <feGaussianBlur stdDeviation="24" />
                  </filter>
                </defs>
                <polygon
                  points={`${cone.ox},${cone.oy} ${cone.p1x},${cone.p1y} ${cone.p2x},${cone.p2y}`}
                  fill={`url(#${gradId})`}
                  filter={`url(#${gradId}-blur)`}
                />
              </svg>
              {/* Soft spotlight source bloom */}
              <div
                aria-hidden="true"
                style={{
                  backgroundImage: `radial-gradient(circle at ${xPct} ${yPct}, rgba(255, 250, 236, ${Math.min(0.82, 0.52 * inten).toFixed(3)}) 0%, rgba(${r}, ${g}, ${b}, ${Math.min(0.5, 0.32 * inten).toFixed(3)}) 10%, rgba(${r}, ${g}, ${b}, 0) ${Math.round(radPct * 0.42)}%)`,
                  mixBlendMode: 'screen',
                }}
                className="absolute inset-0 pointer-events-none"
              />
              {/* Warm target pool bounce */}
              <div
                aria-hidden="true"
                style={{
                  backgroundImage: `radial-gradient(ellipse ${bounceW}% ${bounceH}% at ${bxPct} ${byPct}, rgba(${r}, ${g}, ${b}, ${Math.min(0.52, 0.34 * inten).toFixed(3)}) 0%, rgba(${r}, ${g}, ${b}, ${Math.min(0.22, 0.14 * inten).toFixed(3)}) 52%, rgba(${r}, ${g}, ${b}, 0) 100%)`,
                  mixBlendMode: 'soft-light',
                }}
                className="absolute inset-0 pointer-events-none"
              />
            </React.Fragment>
          );
        }

        if (light.type === 'rim') {
          // Cozy lantern / rim halo
          return (
            <React.Fragment key={`glow_${light.id}`}>
              <div
                aria-hidden="true"
                style={{
                  backgroundImage: `radial-gradient(circle at ${xPct} ${yPct}, rgba(${r}, ${g}, ${b}, ${Math.min(0.82, 0.56 * inten).toFixed(3)}) 0%, rgba(${r}, ${g}, ${b}, ${Math.min(0.42, 0.28 * inten).toFixed(3)}) ${Math.round(radPct * 0.44)}%, rgba(${r}, ${g}, ${b}, ${Math.min(0.14, 0.09 * inten).toFixed(3)}) ${Math.round(radPct * 0.8)}%, rgba(${r}, ${g}, ${b}, 0) ${Math.round(radPct * 1.15)}%)`,
                  mixBlendMode: 'soft-light',
                }}
                className="absolute inset-0 pointer-events-none"
              />
              <div
                aria-hidden="true"
                style={{
                  backgroundImage: `radial-gradient(circle at ${xPct} ${yPct}, rgba(255, 248, 228, ${Math.min(0.72, 0.46 * inten).toFixed(3)}) 0%, rgba(${r}, ${g}, ${b}, ${Math.min(0.52, 0.34 * inten).toFixed(3)}) ${Math.round(radPct * 0.18)}%, rgba(${r}, ${g}, ${b}, 0) ${Math.round(radPct * 0.58)}%)`,
                  mixBlendMode: 'screen',
                }}
                className="absolute inset-0 pointer-events-none"
              />
            </React.Fragment>
          );
        }

        // Default 'ambient' omnidirectional studio bulb
        return (
          <React.Fragment key={`glow_${light.id}`}>
            <div
              aria-hidden="true"
              style={{
                backgroundImage: `radial-gradient(circle at ${xPct} ${yPct}, rgba(${r}, ${g}, ${b}, ${Math.min(0.76, 0.52 * inten).toFixed(3)}) 0%, rgba(${r}, ${g}, ${b}, ${Math.min(0.36, 0.24 * inten).toFixed(3)}) ${Math.round(radPct * 0.46)}%, rgba(${r}, ${g}, ${b}, ${Math.min(0.1, 0.07 * inten).toFixed(3)}) ${Math.round(radPct * 0.84)}%, rgba(${r}, ${g}, ${b}, 0) ${Math.round(radPct * 1.24)}%)`,
                mixBlendMode: 'soft-light',
              }}
              className="absolute inset-0 pointer-events-none"
            />
            <div
              aria-hidden="true"
              style={{
                backgroundImage: `radial-gradient(circle at ${xPct} ${yPct}, rgba(255, 250, 234, ${Math.min(0.58, 0.36 * inten).toFixed(3)}) 0%, rgba(${r}, ${g}, ${b}, ${Math.min(0.38, 0.24 * inten).toFixed(3)}) ${Math.round(radPct * 0.24)}%, rgba(${r}, ${g}, ${b}, 0) ${Math.round(radPct * 0.72)}%)`,
                mixBlendMode: 'screen',
              }}
              className="absolute inset-0 pointer-events-none"
            />
          </React.Fragment>
        );
      })}

      {/* 2. Interactive draggable stage lamp handles (cleanly hidden during exports & when handles are hidden) */}
      {showInteractiveHandles &&
        settings.lights.map((light, index) => {
          const isSelected = settings.selectedLightId === light.id;
          const isDragging = draggingId === light.id;
          const [r, g, b] = hexToRgbTuple(light.colorHex);
          const Icon =
            light.type === 'spotlight'
              ? Flashlight
              : light.type === 'rim'
                ? Flame
                : Lightbulb;

          return (
            <button
              key={`handle_${light.id}`}
              type="button"
              data-testid={`stage-light-handle-${index + 1}`}
              data-light-id={light.id}
              data-x-norm={light.xNorm.toFixed(3)}
              data-y-norm={light.yNorm.toFixed(3)}
              aria-label={`Geser ${light.label} (${Math.round(light.xNorm * 100)}%, ${Math.round(light.yNorm * 100)}%)`}
              title={`${light.label} — geser di panggung untuk mengatur pencahayaan (panah keyboard juga bisa)`}
              onPointerDown={(e) => handlePointerDown(e, light)}
              onPointerMove={(e) => handlePointerMove(e, light.id)}
              onPointerUp={(e) => handlePointerEnd(e, light.id)}
              onPointerCancel={(e) => handlePointerEnd(e, light.id)}
              onKeyDown={(e) => handleKeyDown(e, light)}
              style={{
                left: `${(light.xNorm * 100).toFixed(2)}%`,
                top: `${(light.yNorm * 100).toFixed(2)}%`,
                boxShadow: light.enabled
                  ? `0 0 0 ${isSelected ? 2 : 1}px ${isSelected ? '#E87A3E' : `rgba(${r},${g},${b},0.65)`}, 0 0 ${isDragging ? 26 : 18}px rgba(${r},${g},${b},${isDragging ? 0.8 : 0.55})`
                  : '0 0 0 1px rgba(250,246,240,0.28)',
              }}
              className={`group pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 z-20 flex items-center justify-center w-11 h-11 rounded-full transition-transform touch-none select-none focus-visible:outline-2 focus-visible:outline-[#E87A3E] ${
                isDragging ? 'cursor-grabbing scale-110' : 'cursor-grab hover:scale-105'
              } ${
                light.enabled
                  ? 'bg-[#181411]/[0.78] text-[#FAF6F0]'
                  : 'bg-[#181411]/[0.58] text-[#8E8276] opacity-70'
              }`}
            >
              {/* Soft inner tinted disc matching bulb color */}
              <span
                aria-hidden="true"
                className="flex items-center justify-center w-8 h-8 rounded-full transition-opacity"
                style={{
                  backgroundColor: light.enabled
                    ? `rgba(${r}, ${g}, ${b}, 0.24)`
                    : 'rgba(250, 246, 240, 0.06)',
                }}
              >
                <Icon
                  className="w-4 h-4 shrink-0"
                  style={{
                    color: light.enabled ? light.colorHex : '#8E8276',
                    transform:
                      light.type === 'spotlight'
                        ? `rotate(${135 - light.beamAngleDeg}deg)`
                        : undefined,
                  }}
                />
              </span>

              {/* Compact hover/active label underneath handle */}
              <span
                className={`pointer-events-none absolute top-full mt-1.5 px-2 py-0.5 rounded-md bg-[#181411]/[0.92] border border-[#FAF6F0]/14 text-[10px] font-medium text-[#FAF6F0] whitespace-nowrap transition-opacity ${
                  isDragging || isSelected
                    ? 'opacity-100'
                    : 'opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100'
                }`}
              >
                {light.label}
              </span>
            </button>
          );
        })}
    </div>
  );
};
