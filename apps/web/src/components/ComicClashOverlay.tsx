import React, { useEffect, useState } from 'react';
import { PieceType, House, CellKey } from '@lcch/engine';
import {
  CAZADOR_VAR1_B64,
  CAZADOR_VAR2_B64,
  CAZADOR_VAR3_B64,
} from '../assets/vfx/cazador_b64';
import {
  EXPLORADOR_VAR1_B64,
  EXPLORADOR_VAR2_B64,
  EXPLORADOR_VAR3_B64,
} from '../assets/vfx/explorador_b64';
import {
  BESTIA_VAR1_B64,
  BESTIA_VAR2_B64,
  BESTIA_VAR3_B64,
} from '../assets/vfx/bestia_b64';
import {
  GIGANTE_VAR1_B64,
  GIGANTE_VAR2_B64,
  GIGANTE_VAR3_B64,
} from '../assets/vfx/gigante_b64';
import {
  HECHICERO_VAR1_B64,
  HECHICERO_VAR2_B64,
  HECHICERO_VAR3_B64,
} from '../assets/vfx/hechicero_b64';
import {
  NIGROMANTE_VAR1_B64,
  NIGROMANTE_VAR2_B64,
  NIGROMANTE_VAR3_B64,
  NIGROMANTE_VAR4_B64,
} from '../assets/vfx/nigromante_b64';
import { getNigromanteFatality } from '../assets/vfx/fatality_nigromante_b64';
import { getExploradorFatality } from '../assets/vfx/fatality_explorador_b64';
import { SOVEREIGN_THEMES } from '../assets/vfx/sovereign_portraits_b64';

export interface BesiegedSovereignInfo {
  house: House;
  cellKey: CellKey;
  siegeCount: number;
}

export interface ComicClashEvent {
  id: string;
  attackerType: PieceType;
  attackerHouse: House;
  targetHouse?: House;
  fromPixel?: { x: number; y: number };
  toPixel: { x: number; y: number };
  sovereignPixel?: { x: number; y: number };
  siegeCount?: number;
  isFatal?: boolean;
  moveDistance?: number;
  variation?: 1 | 2 | 3 | 4;
  stackAction?: 'climb' | 'descend';
  besiegedSovereigns?: BesiegedSovereignInfo[];
}

export interface ComicClashOverlayProps {
  clash?: ComicClashEvent | null;
  onAnimationEnd?: () => void;
}

const TOTAL_FRAMES = 12;
const CAZADOR_FRAMES = 30;
const BESTIA_FRAMES = 30;
const EXPLORADOR_FRAMES = 30;
const CAZADOR_RENDER_WIDTH = 412; // Standardized enlarged scale (+38%)
const CAZADOR_RENDER_HEIGHT = 232;
const CAZADOR_HALF_WIDTH = CAZADOR_RENDER_WIDTH / 2;
const CAZADOR_HALF_HEIGHT = CAZADOR_RENDER_HEIGHT / 2;
const BESTIA_RENDER_WIDTH = 412; // Standardized enlarged scale (+38%)
const BESTIA_RENDER_HEIGHT = 232;
const BESTIA_HALF_WIDTH = BESTIA_RENDER_WIDTH / 2;
const BESTIA_HALF_HEIGHT = BESTIA_RENDER_HEIGHT / 2;
const EXPLORADOR_RENDER_WIDTH = 412; // Standardized enlarged scale (+38%)
const EXPLORADOR_RENDER_HEIGHT = 232;
const EXPLORADOR_HALF_WIDTH = EXPLORADOR_RENDER_WIDTH / 2;
const EXPLORADOR_HALF_HEIGHT = EXPLORADOR_RENDER_HEIGHT / 2;
const GIGANTE_FRAMES = 30;
const GIGANTE_RENDER_WIDTH = 480; // Monumental Colossal Cyclops Titan presence (480x270)
const GIGANTE_RENDER_HEIGHT = 270;
const GIGANTE_HALF_WIDTH = GIGANTE_RENDER_WIDTH / 2;
const GIGANTE_HALF_HEIGHT = GIGANTE_RENDER_HEIGHT / 2;
const HECHICERO_FRAMES = 30;
const HECHICERO_RENDER_WIDTH = 412; // Standardized enlarged scale (+38%)
const HECHICERO_RENDER_HEIGHT = 232;
const HECHICERO_HALF_WIDTH = HECHICERO_RENDER_WIDTH / 2;
const HECHICERO_HALF_HEIGHT = HECHICERO_RENDER_HEIGHT / 2;
const NIGROMANTE_FRAMES = 30;
const NIGROMANTE_RENDER_WIDTH = 412; // Enlarged by ~38% so combat details, Oni mask, tentacles and demon eruptions are prominently visible
const NIGROMANTE_RENDER_HEIGHT = 232;
const NIGROMANTE_HALF_WIDTH = NIGROMANTE_RENDER_WIDTH / 2;
const NIGROMANTE_HALF_HEIGHT = NIGROMANTE_RENDER_HEIGHT / 2;

/**
 * 100% Reliable Embedded Spritesheet VFX Overlay.
 * Uses inlined Base64 data URI to completely eliminate network latency,
 * aborted requests (ERR_ABORTED), and browser "broken image" fallback icons.
 */
export const ComicClashOverlay: React.FC<ComicClashOverlayProps> = ({ clash, onAnimationEnd }) => {
  const [visible, setVisible] = useState(false);
  const [frameIndex, setFrameIndex] = useState(0);

  useEffect(() => {
    if (!clash) {
      setVisible(false);
      return;
    }

    setVisible(true);
    setFrameIndex(0);

    // Natural rhythm with dedicated slow-motion holds for each piece type:
    const isCazador = clash.attackerType === 'CZ';
    const isBestia = clash.attackerType === 'BS';
    const isExplorador = clash.attackerType === 'EX';
    const isGigante = clash.attackerType === 'GI';
    const isHechicero = clash.attackerType === 'HE';
    const isNigromante = clash.attackerType === 'NI';
    const isFatal = clash.isFatal || clash.siegeCount === 6;

    const standardCombatHoldDurations = [
      // Frames 0-7: Windup & posture preparation (deliberate, clear preparation)
      50, 50, 52, 52, 54, 54, 56, 56,
      // Frames 8-12: Surge of kinetic strike power (building momentum)
      46, 44, 44, 42, 42,
      // Frames 13-17: Climax impact & theatrical hold (~320ms hold to admire weapons & strike details)
      65, 85, 120, 100, 75,
      // Frames 18-24: Kinetic follow-through & strike dissipation
      50, 50, 48, 48, 52, 52, 54,
      // Frames 25-29: Combat recovery & return to stance
      56, 58, 60, 65, 70,
    ];

    const fatalityHoldDurations = [
      // Frames 0-7: Executioner approaches victim / Sovereign turns in terror
      60, 60, 62, 62, 64, 64, 66, 68,
      // Frames 8-12: Lethal strike descends / Demonic possession surge
      52, 50, 48, 46, 46,
      // Frames 13-17: The Fatal Blow & Sovereign portrait shattering hold (~480ms cinematic impact!)
      90, 140, 180, 140, 100,
      // Frames 18-24: Sovereign soul is consumed into the obsidian void
      60, 60, 58, 58, 62, 65, 68,
      // Frames 25-29: Executioner poses over the vanquished remains / Dark victory
      70, 75, 80, 90, 110,
    ];

    const giganteCombatHoldDurations = [
      // Frames 0-7: Monumental windup
      54, 54, 54, 56, 56, 58, 58, 60,
      // Frames 8-12: Colossal seismic descent
      48, 46, 46, 44, 44,
      // Frames 13-17: Monumental ground shatter & earthquake impact hold (~380ms)
      75, 100, 140, 110, 85,
      // Frames 18-24: Shockwave dissipation
      54, 54, 50, 50, 54, 56, 56,
      // Frames 25-29: Titan recovery
      60, 62, 65, 70, 75,
    ];

    const frameDurations = isFatal
      ? fatalityHoldDurations
      : isCazador
      ? standardCombatHoldDurations
      : isBestia
      ? standardCombatHoldDurations
      : isExplorador
      ? standardCombatHoldDurations
      : isGigante
      ? giganteCombatHoldDurations
      : isHechicero
      ? standardCombatHoldDurations
      : isNigromante
      ? standardCombatHoldDurations
      : [40, 45, 50, 50, 55, 60, 180, 260, 140, 65, 60, 55];
    let cur = 0;
    let timerId: any;

    const advance = () => {
      const maxFrames = isCazador
        ? CAZADOR_FRAMES
        : isBestia
        ? BESTIA_FRAMES
        : isExplorador
        ? EXPLORADOR_FRAMES
        : isGigante
        ? GIGANTE_FRAMES
        : isHechicero
        ? HECHICERO_FRAMES
        : isNigromante
        ? NIGROMANTE_FRAMES
        : TOTAL_FRAMES;
      if (cur < maxFrames - 1) {
        cur++;
        setFrameIndex(cur);
        timerId = setTimeout(advance, frameDurations[cur] ?? 70);
      } else {
        timerId = setTimeout(() => {
          setVisible(false);
          if (onAnimationEnd) onAnimationEnd();
        }, 60);
      }
    };

    timerId = setTimeout(advance, frameDurations[0]);

    return () => {
      if (timerId) clearTimeout(timerId);
    };
  }, [clash?.id]);

  if (!clash || !visible) return null;

  const { attackerType, fromPixel, toPixel, sovereignPixel } = clash;
  const isFatal = clash.isFatal || clash.siegeCount === 6;

  // Position calculation
  const targetX = sovereignPixel ? sovereignPixel.x : toPixel.x;
  const targetY = sovereignPixel ? sovereignPixel.y : toPixel.y;
  const midX = (toPixel.x + targetX) / 2;
  const midY = (toPixel.y + targetY) / 2;

  // Dynamic 3-Move rotation per turn for Cazador (CZ): 1 -> 2 -> 3 -> 1 -> 2 -> 3
  const cazadorVariation: 1 | 2 | 3 =
    (clash.variation && clash.variation <= 3 ? (clash.variation as 1 | 2 | 3) : undefined) ??
    ((((Math.abs(Math.round(clash.toPixel.x * 7 + clash.toPixel.y * 13))) % 3) + 1) as 1 | 2 | 3);

  const cazadorSheet =
    cazadorVariation === 1 ? CAZADOR_VAR1_B64 :
    cazadorVariation === 2 ? CAZADOR_VAR2_B64 :
    CAZADOR_VAR3_B64;

  const cazadorShouldFlip =
    (sovereignPixel && sovereignPixel.x < toPixel.x) ||
    (fromPixel && fromPixel.x > toPixel.x);

  // Dynamic 3-Move rotation per turn for Bestia (BS): 1 -> 2 -> 3 -> 1 -> 2 -> 3
  const bestiaVariation: 1 | 2 | 3 =
    (clash.variation && clash.variation <= 3 ? (clash.variation as 1 | 2 | 3) : undefined) ??
    ((((Math.abs(Math.round(clash.toPixel.x * 7 + clash.toPixel.y * 13))) % 3) + 1) as 1 | 2 | 3);

  const bestiaSheet =
    bestiaVariation === 1 ? BESTIA_VAR1_B64 :
    bestiaVariation === 2 ? BESTIA_VAR2_B64 :
    BESTIA_VAR3_B64;

  const bestiaShouldFlip =
    (sovereignPixel && sovereignPixel.x < toPixel.x) ||
    (fromPixel && fromPixel.x > toPixel.x);

  // Dynamic 3-Move rotation per turn for Explorador (EX): 1 -> 2 -> 3 -> 1 -> 2 -> 3
  const exploradorVariation: 1 | 2 | 3 =
    (clash.variation && clash.variation <= 3 ? (clash.variation as 1 | 2 | 3) : undefined) ??
    ((((Math.abs(Math.round(clash.toPixel.x * 7 + clash.toPixel.y * 13))) % 3) + 1) as 1 | 2 | 3);

  const exploradorSheet =
    exploradorVariation === 1 ? EXPLORADOR_VAR1_B64 :
    exploradorVariation === 2 ? EXPLORADOR_VAR2_B64 :
    EXPLORADOR_VAR3_B64;

  const exploradorShouldFlip =
    (sovereignPixel && sovereignPixel.x < toPixel.x) ||
    (fromPixel && fromPixel.x > toPixel.x);

  // Dynamic 3-Move rotation per turn for Gigante (GI): 1 -> 2 -> 3 -> 1 -> 2 -> 3
  const giganteVariation: 1 | 2 | 3 =
    (clash.variation && clash.variation <= 3 ? (clash.variation as 1 | 2 | 3) : undefined) ??
    ((((Math.abs(Math.round(clash.toPixel.x * 7 + clash.toPixel.y * 13))) % 3) + 1) as 1 | 2 | 3);

  const giganteSheet =
    giganteVariation === 1 ? GIGANTE_VAR1_B64 :
    giganteVariation === 2 ? GIGANTE_VAR2_B64 :
    GIGANTE_VAR3_B64;

  const giganteShouldFlip =
    (sovereignPixel && sovereignPixel.x < toPixel.x) ||
    (fromPixel && fromPixel.x > toPixel.x);

  // Dynamic 3-Move rotation per turn for Hechicero (HE): 1 -> 2 -> 3 -> 1 -> 2 -> 3
  const hechiceroVariation: 1 | 2 | 3 =
    (clash.variation && clash.variation <= 3 ? (clash.variation as 1 | 2 | 3) : undefined) ??
    ((((Math.abs(Math.round(clash.toPixel.x * 7 + clash.toPixel.y * 13))) % 3) + 1) as 1 | 2 | 3);

  const hechiceroSheet =
    hechiceroVariation === 1 ? HECHICERO_VAR1_B64 :
    hechiceroVariation === 2 ? HECHICERO_VAR2_B64 :
    HECHICERO_VAR3_B64;

  const hechiceroShouldFlip =
    (sovereignPixel && sovereignPixel.x < toPixel.x) ||
    (fromPixel && fromPixel.x > toPixel.x);

  // Dynamic 4-Move rotation per turn for Nigromante (NI): 1 -> 2 -> 3 -> 4 -> 1 -> 2...
  const nigromanteVariation: 1 | 2 | 3 | 4 =
    (clash.variation as 1 | 2 | 3 | 4) ??
    ((((Math.abs(Math.round(clash.toPixel.x * 7 + clash.toPixel.y * 13))) % 4) + 1) as 1 | 2 | 3 | 4);

  const nigromanteSheet =
    nigromanteVariation === 1
      ? NIGROMANTE_VAR1_B64
      : nigromanteVariation === 2
      ? NIGROMANTE_VAR2_B64
      : nigromanteVariation === 3
      ? NIGROMANTE_VAR3_B64
      : NIGROMANTE_VAR4_B64;

  const nigromanteShouldFlip =
    (sovereignPixel && sovereignPixel.x < toPixel.x) ||
    (fromPixel && fromPixel.x > toPixel.x);

  return (
    <g key={clash.id} pointerEvents="none" className="select-none z-50">
      <defs>
        <clipPath id="cazador-frame-clip">
          <rect
            x={-CAZADOR_HALF_WIDTH}
            y={-CAZADOR_HALF_HEIGHT - 25}
            width={CAZADOR_RENDER_WIDTH}
            height={CAZADOR_RENDER_HEIGHT + 50}
          />
        </clipPath>
        <clipPath id="explorador-frame-clip">
          <rect
            x={-EXPLORADOR_HALF_WIDTH}
            y={-EXPLORADOR_HALF_HEIGHT - 25}
            width={EXPLORADOR_RENDER_WIDTH}
            height={EXPLORADOR_RENDER_HEIGHT + 50}
          />
        </clipPath>
        <clipPath id="bestia-frame-clip">
          <rect
            x={-BESTIA_HALF_WIDTH}
            y={-BESTIA_HALF_HEIGHT - 25}
            width={BESTIA_RENDER_WIDTH}
            height={BESTIA_RENDER_HEIGHT + 50}
          />
        </clipPath>
        <clipPath id="gigante-frame-clip">
          <rect
            x={-GIGANTE_HALF_WIDTH}
            y={-GIGANTE_HALF_HEIGHT - 25}
            width={GIGANTE_RENDER_WIDTH}
            height={GIGANTE_RENDER_HEIGHT + 50}
          />
        </clipPath>
        <clipPath id="hechicero-frame-clip">
          <rect
            x={-HECHICERO_HALF_WIDTH}
            y={-HECHICERO_HALF_HEIGHT - 25}
            width={HECHICERO_RENDER_WIDTH}
            height={HECHICERO_RENDER_HEIGHT + 50}
          />
        </clipPath>
        <clipPath id="nigromante-frame-clip">
          <rect
            x={-NIGROMANTE_HALF_WIDTH}
            y={-NIGROMANTE_HALF_HEIGHT - 25}
            width={NIGROMANTE_RENDER_WIDTH}
            height={NIGROMANTE_RENDER_HEIGHT + 50}
          />
        </clipPath>
        <radialGradient id="cazador-backdrop-aura" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#030712" stopOpacity="0.88" />
          <stop offset="40%" stopColor="#0f172a" stopOpacity="0.75" />
          <stop offset="70%" stopColor="#f59e0b" stopOpacity="0.25" />
          <stop offset="88%" stopColor="#fbbf24" stopOpacity="0.15" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="bestia-backdrop-aura" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#05010a" stopOpacity="0.88" />
          <stop offset="40%" stopColor="#1a050d" stopOpacity="0.75" />
          <stop offset="70%" stopColor="#ef4444" stopOpacity="0.28" />
          <stop offset="88%" stopColor="#f87171" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="explorador-backdrop-aura" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#020817" stopOpacity="0.88" />
          <stop offset="40%" stopColor="#082f49" stopOpacity="0.75" />
          <stop offset="70%" stopColor="#06b6d4" stopOpacity="0.25" />
          <stop offset="88%" stopColor="#fde047" stopOpacity="0.15" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="gigante-backdrop-aura" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#140b02" stopOpacity="0.90" />
          <stop offset="40%" stopColor="#291505" stopOpacity="0.78" />
          <stop offset="70%" stopColor="#d97706" stopOpacity="0.30" />
          <stop offset="88%" stopColor="#eab308" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="hechicero-backdrop-aura" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#080214" stopOpacity="0.88" />
          <stop offset="40%" stopColor="#1e0b36" stopOpacity="0.75" />
          <stop offset="70%" stopColor="#a855f7" stopOpacity="0.28" />
          <stop offset="88%" stopColor="#38bdf8" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="nigromante-backdrop-aura" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#020617" stopOpacity="0.88" />
          <stop offset="40%" stopColor="#0f172a" stopOpacity="0.75" />
          <stop offset="70%" stopColor="#10b981" stopOpacity="0.25" />
          <stop offset="88%" stopColor="#a855f7" stopOpacity="0.15" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="fatality-backdrop-aura" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#000000" stopOpacity="0.95" />
          <stop offset="35%" stopColor="#090514" stopOpacity="0.90" />
          <stop offset="65%" stopColor="#3b0764" stopOpacity="0.60" />
          <stop offset="85%" stopColor="#10b981" stopOpacity="0.30" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0" />
        </radialGradient>
        <clipPath id="fatality-sovereign-hex-clip">
          <polygon points="0,-48 41.5,-24 41.5,24 0,48 -41.5,24 -41.5,-24" />
        </clipPath>
        <linearGradient id="explorador-top-feather-grad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="12%" stopColor="#ffffff" stopOpacity="0.75" />
          <stop offset="20%" stopColor="#ffffff" stopOpacity="1" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="1" />
        </linearGradient>
        <mask id="explorador-fatality-mask">
          <rect
            x={-EXPLORADOR_HALF_WIDTH}
            y={-EXPLORADOR_HALF_HEIGHT}
            width={EXPLORADOR_RENDER_WIDTH}
            height={EXPLORADOR_RENDER_HEIGHT}
            fill="url(#explorador-top-feather-grad)"
          />
        </mask>
        <radialGradient id="celestial-beam-flare-grad" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
          <stop offset="25%" stopColor="#fef08a" stopOpacity="0.95" />
          <stop offset="55%" stopColor="#38bdf8" stopOpacity="0.6" />
          <stop offset="80%" stopColor="#10b981" stopOpacity="0.25" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* 1. Kinetic Streaks between Origin and Destination (Frames 0-7) */}
      {attackerType === 'CZ' && fromPixel && frameIndex < 8 && (
        <line
          x1={fromPixel.x}
          y1={fromPixel.y}
          x2={midX}
          y2={midY}
          stroke="#f59e0b"
          strokeWidth="3"
          strokeDasharray="16 8"
          strokeLinecap="round"
          opacity={frameIndex === 0 ? 0.85 : 0.45}
        />
      )}
      {attackerType === 'BS' && fromPixel && frameIndex < 8 && (
        <g>
          <line
            x1={fromPixel.x}
            y1={fromPixel.y}
            x2={midX}
            y2={midY}
            stroke="#ef4444"
            strokeWidth="3.5"
            strokeDasharray="16 8"
            strokeLinecap="round"
            opacity={frameIndex < 3 ? 0.9 : 0.45}
          />
          <line
            x1={fromPixel.x}
            y1={fromPixel.y}
            x2={midX}
            y2={midY}
            stroke="#f59e0b"
            strokeWidth="1.5"
            strokeDasharray="6 6"
            strokeLinecap="round"
            opacity={0.7}
          />
        </g>
      )}
      {attackerType === 'EX' && fromPixel && frameIndex < 4 && (
        <g>
          <line
            x1={fromPixel.x}
            y1={fromPixel.y}
            x2={midX}
            y2={midY}
            stroke="#fbbf24"
            strokeWidth="3.5"
            strokeDasharray="12 6"
            strokeLinecap="round"
            opacity={frameIndex === 0 ? 0.9 : 0.5}
          />
          <line
            x1={fromPixel.x}
            y1={fromPixel.y}
            x2={midX}
            y2={midY}
            stroke="#38bdf8"
            strokeWidth="1.5"
            strokeDasharray="6 6"
            strokeLinecap="round"
            opacity={0.65}
          />
        </g>
      )}
      {attackerType === 'GI' && fromPixel && frameIndex < 8 && (
        <g>
          <line
            x1={fromPixel.x}
            y1={fromPixel.y}
            x2={midX}
            y2={midY}
            stroke="#d97706"
            strokeWidth="4"
            strokeDasharray="14 8"
            strokeLinecap="round"
            opacity={frameIndex < 4 ? 0.9 : 0.5}
            filter="drop-shadow(0 0 8px rgba(217, 119, 6, 0.8))"
          />
          <line
            x1={fromPixel.x}
            y1={fromPixel.y}
            x2={midX}
            y2={midY}
            stroke="#fbbf24"
            strokeWidth="2"
            strokeDasharray="6 6"
            strokeLinecap="round"
            opacity={0.7}
          />
        </g>
      )}
      {attackerType === 'HE' && fromPixel && frameIndex < 8 && (
        <g>
          <line
            x1={fromPixel.x}
            y1={fromPixel.y}
            x2={midX}
            y2={midY}
            stroke="#eab308"
            strokeWidth="3.5"
            strokeDasharray="14 7"
            strokeLinecap="round"
            opacity={frameIndex < 4 ? 0.9 : 0.5}
            filter="drop-shadow(0 0 8px rgba(234, 179, 8, 0.8))"
          />
          <line
            x1={fromPixel.x}
            y1={fromPixel.y}
            x2={midX}
            y2={midY}
            stroke="#ef4444"
            strokeWidth="2"
            strokeDasharray="6 6"
            strokeLinecap="round"
            opacity={0.7}
          />
        </g>
      )}
      {attackerType === 'NI' && fromPixel && frameIndex < 8 && (
        <g>
          <line
            x1={fromPixel.x}
            y1={fromPixel.y}
            x2={midX}
            y2={midY}
            stroke="#10b981"
            strokeWidth="3.5"
            strokeDasharray="16 8"
            strokeLinecap="round"
            opacity={frameIndex < 3 ? 0.9 : 0.45}
            filter="drop-shadow(0 0 8px rgba(16, 185, 129, 0.8))"
          />
          <line
            x1={fromPixel.x}
            y1={fromPixel.y}
            x2={midX}
            y2={midY}
            stroke="#a855f7"
            strokeWidth="2"
            opacity={frameIndex < 4 ? 0.8 : 0.3}
          />
        </g>
      )}

      {/* 2. Expanding Geometric Impact Ring during Climax (Frames 12-16) for Explorador */}
      {attackerType === 'EX' && (frameIndex >= 12 && frameIndex <= 16) && (
        <g transform={`translate(${midX}, ${midY})`}>
          <circle
            cx="0"
            cy="0"
            r={frameIndex === 14 ? 88 : 64}
            fill="none"
            stroke="#fde047"
            strokeWidth="2.5"
            opacity={frameIndex === 14 ? 0.85 : 0.45}
          />
        </g>
      )}

      {/* 3. 2D Action Assassin Strike for Cazador (CZ) - 3 Dynamic Combat Moves */}
      {attackerType === 'CZ' && (
        <g transform={`translate(${midX}, ${midY})`}>
          {/* A. Theatrical Dark Eclipse Backdrop */}
          <ellipse
            cx="0"
            cy="0"
            rx="185"
            ry="115"
            fill="url(#cazador-backdrop-aura)"
            opacity={frameIndex < 3 ? 0.5 + frameIndex * 0.15 : frameIndex > 25 ? (29 - frameIndex) * 0.2 : 0.95}
          />

          {/* B. Anchoring Floor Rune Ring */}
          <g opacity={frameIndex < 3 ? frameIndex * 0.3 : frameIndex > 25 ? (29 - frameIndex) * 0.2 : 0.85}>
            <ellipse
              cx="0"
              cy="84"
              rx="120"
              ry="34"
              fill="none"
              stroke="#f59e0b"
              strokeWidth="2.2"
              strokeDasharray="10 6"
              filter="drop-shadow(0 0 12px rgba(245, 158, 11, 0.9))"
            />
            <ellipse
              cx="0"
              cy="84"
              rx="80"
              ry="22"
              fill="none"
              stroke="#fbbf24"
              strokeWidth="1.8"
              opacity="0.8"
              filter="drop-shadow(0 0 8px rgba(251, 191, 36, 0.85))"
            />
          </g>

          {/* C. Luminous Amber & Sapphire Ground Shockwave on Climax Impact (Frames 13-17) */}
          {(frameIndex >= 13 && frameIndex <= 17) && (
            <g>
              <ellipse
                cx="0"
                cy="84"
                rx={frameIndex === 15 ? 120 : 88}
                ry={frameIndex === 15 ? 42 : 30}
                fill="none"
                stroke="#38bdf8"
                strokeWidth={frameIndex === 15 ? '3.8' : '2.2'}
                opacity={frameIndex === 15 ? 0.95 : 0.6}
                filter="drop-shadow(0 0 16px rgba(56, 189, 248, 0.9))"
              />
              <circle
                cx="0"
                cy="84"
                r={frameIndex === 15 ? 68 : 46}
                fill="none"
                stroke="#fbbf24"
                strokeWidth={frameIndex === 15 ? '2.8' : '1.8'}
                opacity={frameIndex === 15 ? 0.9 : 0.5}
                filter="drop-shadow(0 0 12px rgba(251, 191, 36, 0.85))"
              />
            </g>
          )}

          {/* D. Enlarged Cazador Spritesheet with Luminous Rim Light */}
          <g transform={cazadorShouldFlip ? 'scale(-1, 1)' : undefined}>
            <g clipPath="url(#cazador-frame-clip)">
              <image
                href={cazadorSheet}
                xlinkHref={cazadorSheet}
                x={-CAZADOR_HALF_WIDTH - frameIndex * CAZADOR_RENDER_WIDTH}
                y={-CAZADOR_HALF_HEIGHT}
                width={CAZADOR_RENDER_WIDTH * CAZADOR_FRAMES}
                height={CAZADOR_RENDER_HEIGHT}
                style={{
                  opacity: 1,
                  imageRendering: 'auto',
                  filter:
                    'drop-shadow(0 0 10px rgba(245, 158, 11, 0.75)) drop-shadow(0 0 24px rgba(251, 191, 36, 0.5)) drop-shadow(0 6px 14px rgba(0, 0, 0, 0.95)) contrast(1.08) brightness(1.06)',
                }}
              />
            </g>
          </g>
        </g>
      )}

      {/* 4. Angelic Armored Winged Scout for Explorador (EX) - 3 Dynamic Combat Moves */}
      {attackerType === 'EX' && !isFatal && (
        <g transform={`translate(${midX}, ${midY})`}>
          {/* A. Theatrical Dark Eclipse Backdrop */}
          <ellipse
            cx="0"
            cy="0"
            rx="185"
            ry="115"
            fill="url(#explorador-backdrop-aura)"
            opacity={frameIndex < 3 ? 0.5 + frameIndex * 0.15 : frameIndex > 25 ? (29 - frameIndex) * 0.2 : 0.95}
          />

          {/* B. Anchoring Floor Rune Ring */}
          <g opacity={frameIndex < 3 ? frameIndex * 0.3 : frameIndex > 25 ? (29 - frameIndex) * 0.2 : 0.85}>
            <ellipse
              cx="0"
              cy="84"
              rx="120"
              ry="34"
              fill="none"
              stroke="#06b6d4"
              strokeWidth="2.2"
              strokeDasharray="10 6"
              filter="drop-shadow(0 0 12px rgba(6, 182, 212, 0.9))"
            />
            <ellipse
              cx="0"
              cy="84"
              rx="80"
              ry="22"
              fill="none"
              stroke="#fde047"
              strokeWidth="1.8"
              opacity="0.8"
              filter="drop-shadow(0 0 8px rgba(253, 224, 71, 0.85))"
            />
          </g>

          {/* C. Luminous Gold & Cyan Ground Shockwave on Climax Impact (Frames 13-17) */}
          {(frameIndex >= 13 && frameIndex <= 17) && (
            <g>
              <ellipse
                cx="0"
                cy="84"
                rx={frameIndex === 15 ? 120 : 88}
                ry={frameIndex === 15 ? 42 : 30}
                fill="none"
                stroke="#06b6d4"
                strokeWidth={frameIndex === 15 ? '3.8' : '2.2'}
                opacity={frameIndex === 15 ? 0.95 : 0.6}
                filter="drop-shadow(0 0 16px rgba(6, 182, 212, 0.9))"
              />
              <circle
                cx="0"
                cy="84"
                r={frameIndex === 15 ? 68 : 46}
                fill="none"
                stroke="#fde047"
                strokeWidth={frameIndex === 15 ? '2.8' : '1.8'}
                opacity={frameIndex === 15 ? 0.9 : 0.5}
                filter="drop-shadow(0 0 12px rgba(253, 224, 71, 0.85))"
              />
            </g>
          )}

          {/* D. Enlarged Explorador Spritesheet with Luminous Rim Light */}
          <g transform={exploradorShouldFlip ? 'scale(-1, 1)' : undefined}>
            <g clipPath="url(#explorador-frame-clip)">
              <image
                href={exploradorSheet}
                xlinkHref={exploradorSheet}
                x={-EXPLORADOR_HALF_WIDTH - frameIndex * EXPLORADOR_RENDER_WIDTH}
                y={-EXPLORADOR_HALF_HEIGHT}
                width={EXPLORADOR_RENDER_WIDTH * EXPLORADOR_FRAMES}
                height={EXPLORADOR_RENDER_HEIGHT}
                style={{
                  opacity: 1,
                  imageRendering: 'auto',
                  filter:
                    'drop-shadow(0 0 10px rgba(6, 182, 212, 0.75)) drop-shadow(0 0 24px rgba(253, 224, 71, 0.5)) drop-shadow(0 6px 14px rgba(0, 0, 0, 0.95)) contrast(1.08) brightness(1.06)',
                }}
              />
            </g>
          </g>
        </g>
      )}

      {/* 5. 2D Action Predatory Beast Strike for Bestia Saltadora (BS) - 3 Dynamic Combat Moves */}
      {attackerType === 'BS' && (
        <g transform={`translate(${midX}, ${midY})`}>
          {/* A. Theatrical Dark Eclipse Backdrop */}
          <ellipse
            cx="0"
            cy="0"
            rx="185"
            ry="115"
            fill="url(#bestia-backdrop-aura)"
            opacity={frameIndex < 3 ? 0.5 + frameIndex * 0.15 : frameIndex > 25 ? (29 - frameIndex) * 0.2 : 0.95}
          />

          {/* B. Anchoring Floor Rune Ring */}
          <g opacity={frameIndex < 3 ? frameIndex * 0.3 : frameIndex > 25 ? (29 - frameIndex) * 0.2 : 0.85}>
            <ellipse
              cx="0"
              cy="84"
              rx="120"
              ry="34"
              fill="none"
              stroke="#ef4444"
              strokeWidth="2.2"
              strokeDasharray="10 6"
              filter="drop-shadow(0 0 12px rgba(239, 68, 68, 0.9))"
            />
            <ellipse
              cx="0"
              cy="84"
              rx="80"
              ry="22"
              fill="none"
              stroke="#f97316"
              strokeWidth="1.8"
              opacity="0.8"
              filter="drop-shadow(0 0 8px rgba(249, 115, 22, 0.85))"
            />
          </g>

          {/* C. Luminous Crimson & Gold Ground Shockwave on Climax Impact (Frames 13-17) */}
          {(frameIndex >= 13 && frameIndex <= 17) && (
            <g>
              <ellipse
                cx="0"
                cy="84"
                rx={frameIndex === 15 ? 120 : 88}
                ry={frameIndex === 15 ? 42 : 30}
                fill="none"
                stroke="#ef4444"
                strokeWidth={frameIndex === 15 ? '3.8' : '2.2'}
                opacity={frameIndex === 15 ? 0.95 : 0.6}
                filter="drop-shadow(0 0 16px rgba(239, 68, 68, 0.9))"
              />
              <circle
                cx="0"
                cy="84"
                r={frameIndex === 15 ? 68 : 46}
                fill="none"
                stroke="#f59e0b"
                strokeWidth={frameIndex === 15 ? '2.8' : '1.8'}
                opacity={frameIndex === 15 ? 0.9 : 0.5}
                filter="drop-shadow(0 0 12px rgba(245, 158, 11, 0.85))"
              />
            </g>
          )}

          {/* D. Enlarged Bestia Spritesheet with Luminous Rim Light */}
          <g transform={bestiaShouldFlip ? 'scale(-1, 1)' : undefined}>
            <g clipPath="url(#bestia-frame-clip)">
              <image
                href={bestiaSheet}
                xlinkHref={bestiaSheet}
                x={-BESTIA_HALF_WIDTH - frameIndex * BESTIA_RENDER_WIDTH}
                y={-BESTIA_HALF_HEIGHT}
                width={BESTIA_RENDER_WIDTH * BESTIA_FRAMES}
                height={BESTIA_RENDER_HEIGHT}
                style={{
                  opacity: 1,
                  imageRendering: 'auto',
                  filter:
                    'drop-shadow(0 0 10px rgba(239, 68, 68, 0.75)) drop-shadow(0 0 24px rgba(248, 113, 113, 0.5)) drop-shadow(0 6px 14px rgba(0, 0, 0, 0.95)) contrast(1.08) brightness(1.06)',
                }}
              />
            </g>
          </g>
        </g>
      )}

      {/* 6. Colossal Cyclops Titan for Gigante (GI) - 3 Dynamic Combat Moves */}
      {attackerType === 'GI' && (() => {
        const giganteVerticalOffset =
          clash.stackAction === 'climb'
            ? (frameIndex < 14 ? -Math.round((frameIndex / 14) * 14) : -14)
            : clash.stackAction === 'descend'
            ? (frameIndex < 14 ? -Math.round(14 * (1 - frameIndex / 14)) : 0)
            : 0;

        return (
          <g transform={`translate(${midX}, ${midY + giganteVerticalOffset})`}>
            {/* A. Theatrical Dark Eclipse Backdrop (Monumental 480x270 presence) */}
            <ellipse
              cx="0"
              cy="0"
              rx="215"
              ry="135"
              fill="url(#gigante-backdrop-aura)"
              opacity={frameIndex < 3 ? 0.5 + frameIndex * 0.15 : frameIndex > 25 ? (29 - frameIndex) * 0.2 : 0.95}
            />

            {/* B. Monumental Floor Rune Ring */}
            <g opacity={frameIndex < 3 ? frameIndex * 0.3 : frameIndex > 25 ? (29 - frameIndex) * 0.2 : 0.85}>
              <ellipse
                cx="0"
                cy="98"
                rx="140"
                ry="40"
                fill="none"
                stroke="#d97706"
                strokeWidth="2.5"
                strokeDasharray="12 6"
                filter="drop-shadow(0 0 14px rgba(217, 119, 6, 0.95))"
              />
              <ellipse
                cx="0"
                cy="98"
                rx="95"
                ry="26"
                fill="none"
                stroke="#eab308"
                strokeWidth="2.0"
                opacity="0.8"
                filter="drop-shadow(0 0 10px rgba(234, 179, 8, 0.9))"
              />
            </g>

            {/* Climbing elevation badge/indicator during climb */}
            {clash.stackAction === 'climb' && frameIndex >= 10 && (
              <g transform="translate(0, -115)" opacity={frameIndex >= 14 ? 0.9 : 0.5}>
                <polygon
                  points="0,-8 10,6 -10,6"
                  fill="#f59e0b"
                  filter="drop-shadow(0 0 6px rgba(245, 158, 11, 0.9))"
                />
              </g>
            )}

            {/* C. Luminous Golden Volcanic Ground Shatter on Climax Impact (Frames 13-17) */}
            {(frameIndex >= 13 && frameIndex <= 17) && (
              <g>
                <ellipse
                  cx="0"
                  cy="98"
                  rx={frameIndex === 15 ? 150 : 110}
                  ry={frameIndex === 15 ? 54 : 38}
                  fill="none"
                  stroke="#d97706"
                  strokeWidth={frameIndex === 15 ? '4.5' : '2.8'}
                  opacity={frameIndex === 15 ? 0.98 : 0.65}
                  filter="drop-shadow(0 0 20px rgba(217, 119, 6, 0.95))"
                />
                <circle
                  cx="0"
                  cy="98"
                  r={frameIndex === 15 ? 85 : 58}
                  fill="none"
                  stroke="#fbbf24"
                  strokeWidth="3"
                  opacity={frameIndex === 15 ? 0.92 : 0.5}
                  filter="drop-shadow(0 0 14px rgba(251, 191, 36, 0.9))"
                />
              </g>
            )}

            {/* D. Monumental Gigante Spritesheet with Luminous Rim Light */}
            <g transform={giganteShouldFlip ? 'scale(-1, 1)' : undefined}>
              <g clipPath="url(#gigante-frame-clip)">
                <image
                  href={giganteSheet}
                  xlinkHref={giganteSheet}
                  x={-GIGANTE_HALF_WIDTH - frameIndex * GIGANTE_RENDER_WIDTH}
                  y={-GIGANTE_HALF_HEIGHT}
                  width={GIGANTE_RENDER_WIDTH * GIGANTE_FRAMES}
                  height={GIGANTE_RENDER_HEIGHT}
                  style={{
                    opacity: 1,
                    imageRendering: 'auto',
                    filter:
                      'drop-shadow(0 0 12px rgba(217, 119, 6, 0.8)) drop-shadow(0 0 28px rgba(234, 179, 8, 0.55)) drop-shadow(0 8px 18px rgba(0, 0, 0, 0.95)) contrast(1.10) brightness(1.06)',
                  }}
                />
              </g>
            </g>
          </g>
        );
      })()}

      {/* 7. Ultra-Modern Aristocratic Sorcerer for Hechicero (HE) - 3 Dynamic Combat Moves */}
      {attackerType === 'HE' && (
        <g transform={`translate(${midX}, ${midY})`}>
          {/* A. Theatrical Dark Eclipse Backdrop */}
          <ellipse
            cx="0"
            cy="0"
            rx="185"
            ry="115"
            fill="url(#hechicero-backdrop-aura)"
            opacity={frameIndex < 3 ? 0.5 + frameIndex * 0.15 : frameIndex > 25 ? (29 - frameIndex) * 0.2 : 0.95}
          />

          {/* B. Anchoring Floor Rune Ring */}
          <g opacity={frameIndex < 3 ? frameIndex * 0.3 : frameIndex > 25 ? (29 - frameIndex) * 0.2 : 0.85}>
            <ellipse
              cx="0"
              cy="84"
              rx="120"
              ry="34"
              fill="none"
              stroke="#a855f7"
              strokeWidth="2.2"
              strokeDasharray="10 6"
              filter="drop-shadow(0 0 12px rgba(168, 85, 247, 0.9))"
            />
            <ellipse
              cx="0"
              cy="84"
              rx="80"
              ry="22"
              fill="none"
              stroke="#38bdf8"
              strokeWidth="1.8"
              opacity="0.8"
              filter="drop-shadow(0 0 8px rgba(56, 189, 248, 0.85))"
            />
          </g>

          {/* C. Luminous Astral Runic Ground Shockwave on Climax Impact (Frames 13-17) */}
          {(frameIndex >= 13 && frameIndex <= 17) && (
            <g>
              <ellipse
                cx="0"
                cy="84"
                rx={frameIndex === 15 ? 120 : 88}
                ry={frameIndex === 15 ? 42 : 30}
                fill="none"
                stroke="#a855f7"
                strokeWidth={frameIndex === 15 ? '3.8' : '2.2'}
                opacity={frameIndex === 15 ? 0.95 : 0.6}
                filter="drop-shadow(0 0 16px rgba(168, 85, 247, 0.9))"
              />
              <circle
                cx="0"
                cy="84"
                r={frameIndex === 15 ? 68 : 46}
                fill="none"
                stroke="#38bdf8"
                strokeWidth={frameIndex === 15 ? '2.8' : '1.8'}
                opacity={frameIndex === 15 ? 0.9 : 0.5}
                filter="drop-shadow(0 0 12px rgba(56, 189, 248, 0.85))"
              />
            </g>
          )}

          {/* D. Enlarged Hechicero Spritesheet with Luminous Rim Light */}
          <g transform={hechiceroShouldFlip ? 'scale(-1, 1)' : undefined}>
            <g clipPath="url(#hechicero-frame-clip)">
              <image
                href={hechiceroSheet}
                xlinkHref={hechiceroSheet}
                x={-HECHICERO_HALF_WIDTH - frameIndex * HECHICERO_RENDER_WIDTH}
                y={-HECHICERO_HALF_HEIGHT}
                width={HECHICERO_RENDER_WIDTH * HECHICERO_FRAMES}
                height={HECHICERO_RENDER_HEIGHT}
                style={{
                  opacity: 1,
                  imageRendering: 'auto',
                  filter:
                    'drop-shadow(0 0 10px rgba(168, 85, 247, 0.75)) drop-shadow(0 0 24px rgba(56, 189, 248, 0.5)) drop-shadow(0 6px 14px rgba(0, 0, 0, 0.95)) contrast(1.08) brightness(1.06)',
                }}
              />
            </g>
          </g>
        </g>
      )}

      {/* 8. Japanese Kimono, Octopus Tentacle Arm, Oni Half-Mask & Obsidian Mirror for Nigromante (NI) */}
      {attackerType === 'NI' && !isFatal && (
        <g transform={`translate(${midX}, ${midY})`}>
          {/* A. Theatrical Dark Eclipse Backdrop: clears background clutter so character and demons stand out with 100% clarity */}
          <ellipse
            cx="0"
            cy="0"
            rx="185"
            ry="115"
            fill="url(#nigromante-backdrop-aura)"
            opacity={frameIndex < 3 ? 0.5 + frameIndex * 0.15 : frameIndex > 25 ? (29 - frameIndex) * 0.2 : 0.95}
          />

          {/* B. Mystical Eldritch Floor Rune Ring: anchors the enlarged character physically to the board hex */}
          <g opacity={frameIndex < 3 ? frameIndex * 0.3 : frameIndex > 25 ? (29 - frameIndex) * 0.2 : 0.85}>
            <ellipse
              cx="0"
              cy="84"
              rx="120"
              ry="34"
              fill="none"
              stroke="#10b981"
              strokeWidth="2.2"
              strokeDasharray="10 6"
              filter="drop-shadow(0 0 12px rgba(16, 185, 129, 0.9))"
            />
            <ellipse
              cx="0"
              cy="84"
              rx="80"
              ry="22"
              fill="none"
              stroke="#a855f7"
              strokeWidth="1.8"
              opacity="0.8"
              filter="drop-shadow(0 0 8px rgba(168, 85, 247, 0.85))"
            />
          </g>

          {/* C. Luminous Eldritch Soulfire & Void Ground Shockwave on Climax Impact (Frames 13-17) */}
          {frameIndex >= 13 && frameIndex <= 17 && (
            <g>
              <ellipse
                cx="0"
                cy="84"
                rx={frameIndex === 15 ? 130 : 96}
                ry={frameIndex === 15 ? 46 : 32}
                fill="none"
                stroke="#10b981"
                strokeWidth={frameIndex === 15 ? '3.8' : '2.2'}
                opacity={frameIndex === 15 ? 0.98 : 0.65}
                filter="drop-shadow(0 0 18px rgba(16, 185, 129, 0.95))"
              />
              <circle
                cx="0"
                cy="84"
                r={frameIndex === 15 ? 74 : 50}
                fill="none"
                stroke="#a855f7"
                strokeWidth="2.8"
                opacity={frameIndex === 15 ? 0.92 : 0.55}
                filter="drop-shadow(0 0 14px rgba(168, 85, 247, 0.9))"
              />
            </g>
          )}

          {/* D. Enlarged Nigromante Spritesheet with Luminous Rim Light */}
          <g transform={nigromanteShouldFlip ? 'scale(-1, 1)' : undefined}>
            <g clipPath="url(#nigromante-frame-clip)">
              <image
                href={nigromanteSheet}
                xlinkHref={nigromanteSheet}
                x={-NIGROMANTE_HALF_WIDTH - frameIndex * NIGROMANTE_RENDER_WIDTH}
                y={-NIGROMANTE_HALF_HEIGHT}
                width={NIGROMANTE_RENDER_WIDTH * NIGROMANTE_FRAMES}
                height={NIGROMANTE_RENDER_HEIGHT}
                style={{
                  opacity: 1,
                  imageRendering: 'auto',
                  filter:
                    'drop-shadow(0 0 10px rgba(16, 185, 129, 0.75)) drop-shadow(0 0 24px rgba(168, 85, 247, 0.5)) drop-shadow(0 6px 14px rgba(0, 0, 0, 0.95)) contrast(1.08) brightness(1.06)',
                }}
              />
            </g>
          </g>
        </g>
      )}

      {/* 8B. CINEMATIC EXECUTION FATALITY: DUAL-CHARACTER FINISHER (NIGROMANTE VS SOBERANO) */}
      {attackerType === 'NI' && isFatal && (
        <g transform={`translate(${sovereignPixel ? sovereignPixel.x : targetX}, ${sovereignPixel ? sovereignPixel.y : targetY})`}>
          {/* A. Apocalyptic Fatality Void Portal: clears entire board backdrop around the confrontation */}
          <ellipse
            cx="0"
            cy="0"
            rx="230"
            ry="140"
            fill="url(#fatality-backdrop-aura)"
            opacity={frameIndex < 4 ? 0.6 + frameIndex * 0.1 : frameIndex > 25 ? (29 - frameIndex) * 0.2 : 0.98}
          />

          {/* B. House Elemental Energy / Shattered Shards during strike impact (Frames 14-24) */}
          {clash.targetHouse && frameIndex >= 14 && frameIndex <= 24 && (
            <g transform={nigromanteShouldFlip ? 'translate(-80, 0)' : 'translate(80, 0)'}>
              {[0, 45, 90, 135, 180, 225, 270, 315].map((angle, sIdx) => {
                const dist = (frameIndex - 13) * 12;
                const rad = (angle * Math.PI) / 180;
                const sx = Math.cos(rad) * dist;
                const sy = Math.sin(rad) * dist * 0.7;
                const shardSize = Math.max(3, 14 - (frameIndex - 13));
                return (
                  <polygon
                    key={sIdx}
                    points={`${sx},${sy - shardSize} ${sx + shardSize},${sy + shardSize} ${sx - shardSize},${sy + shardSize}`}
                    fill={SOVEREIGN_THEMES[clash.targetHouse!]?.accent ?? '#f59e0b'}
                    opacity={Math.max(0, 1 - (frameIndex - 13) * 0.09)}
                    filter={`drop-shadow(0 0 12px ${SOVEREIGN_THEMES[clash.targetHouse!]?.glow ?? 'rgba(239,68,68,0.95)'})`}
                  />
                );
              })}
            </g>
          )}

          {/* C. Eldritch Underworld Summoning Circle on ground */}
          <g opacity={frameIndex < 4 ? frameIndex * 0.25 : frameIndex > 26 ? (29 - frameIndex) * 0.3 : 0.95}>
            <ellipse
              cx="0"
              cy="76"
              rx="150"
              ry="42"
              fill="none"
              stroke="#10b981"
              strokeWidth="2.8"
              strokeDasharray="12 8"
              filter="drop-shadow(0 0 16px rgba(16, 185, 129, 0.95))"
            />
            <ellipse
              cx="0"
              cy="76"
              rx="100"
              ry="28"
              fill="none"
              stroke="#a855f7"
              strokeWidth="2.2"
              opacity="0.85"
              filter="drop-shadow(0 0 10px rgba(168, 85, 247, 0.9))"
            />
          </g>

          {/* D. Lethal Climax Flash & Hellfire Shockwaves (Frames 13-18) */}
          {frameIndex >= 13 && frameIndex <= 18 && (
            <g>
              <ellipse
                cx="0"
                cy="76"
                rx={frameIndex === 15 ? 170 : 130}
                ry={frameIndex === 15 ? 58 : 42}
                fill="none"
                stroke="#10b981"
                strokeWidth={frameIndex === 15 ? '5' : '3'}
                opacity={frameIndex === 15 ? 1 : 0.75}
                filter="drop-shadow(0 0 24px rgba(16, 185, 129, 1))"
              />
              <circle
                cx="0"
                cy="76"
                r={frameIndex === 15 ? 96 : 70}
                fill="none"
                stroke="#a855f7"
                strokeWidth="3.5"
                opacity={frameIndex === 15 ? 0.95 : 0.65}
                filter="drop-shadow(0 0 18px rgba(168, 85, 247, 0.95))"
              />
            </g>
          )}

          {/* G. Elemental Board Dispersion Particles (Frames 13-28) */}
          {frameIndex >= 13 && frameIndex <= 28 && (() => {
            const dt = frameIndex - 13;
            const houseType = clash.targetHouse ?? 'green';
            const PARTICLE_COUNT = 80;
            const particles: React.ReactNode[] = [];

            for (let i = 0; i < PARTICLE_COUNT; i++) {
              const angle = ((i * 137.5 + (i * 7) % 23) * Math.PI) / 180;
              const speed = 6 + ((i * 17) % 15) * 1.6;
              const drag = 0.94;
              const expansion = (1 - Math.pow(drag, dt)) / (1 - drag);
              let px = Math.cos(angle) * speed * expansion;
              let py = Math.sin(angle) * speed * expansion * 0.75;
              const pAlpha = Math.max(0, 1 - dt / 16);
              const pSize = Math.max(1.8, 3.8 - dt * 0.12);

              if (houseType === 'red') {
                py -= dt * dt * 0.35 + dt * 1.2;
                const emberColor = i % 3 === 0 ? '#fde047' : i % 3 === 1 ? '#f97316' : '#ef4444';
                particles.push(
                  <circle
                    key={`p-${i}`}
                    cx={px}
                    cy={py}
                    r={pSize}
                    fill={emberColor}
                    opacity={pAlpha}
                    filter="drop-shadow(0 0 4px #f97316)"
                  />
                );
              } else if (houseType === 'amber') {
                py += dt * dt * 0.28;
                px += Math.sin(dt * 0.6 + i) * 16;
                const isShard = i % 3 === 0;
                const ashColor = isShard ? '#f59e0b' : i % 2 === 0 ? '#78716c' : '#292524';
                particles.push(
                  <polygon
                    key={`p-${i}`}
                    points={`${px},${py - pSize * 1.8} ${px + pSize * 1.2},${py + pSize * 1.2} ${px - pSize * 1.2},${py + pSize * 1.2}`}
                    fill={ashColor}
                    opacity={pAlpha * 0.9}
                    filter={isShard ? 'drop-shadow(0 0 10px rgba(245, 158, 11, 0.9))' : undefined}
                  />
                );
              } else if (houseType === 'green') {
                const spinAngle = angle + dt * 0.35;
                const radius = speed * expansion + Math.sin(dt * 0.4 + i) * 18;
                px = Math.cos(spinAngle) * radius;
                py = Math.sin(spinAngle) * radius * 0.6 + dt * dt * 0.15;
                const leafColor = i % 4 === 0 ? '#15803d' : i % 4 === 1 ? '#d97706' : i % 4 === 2 ? '#b45309' : '#78350f';
                particles.push(
                  <ellipse
                    key={`p-${i}`}
                    cx={px}
                    cy={py}
                    rx={pSize * 2.4}
                    ry={pSize * 1.1}
                    fill={leafColor}
                    opacity={pAlpha * 0.95}
                    transform={`rotate(${i * 60 + dt * 18}, ${px}, ${py})`}
                    filter="drop-shadow(0 0 3px rgba(180, 83, 9, 0.6))"
                  />
                );
              } else {
                const isSnowflake = i % 2 === 0;
                if (isSnowflake) {
                  py += dt * dt * 0.09 + dt * 0.8;
                  px += Math.sin(dt * 0.5 + i * 2) * 12;
                  particles.push(
                    <circle
                      key={`p-${i}`}
                      cx={px}
                      cy={py}
                      r={pSize * 1.1}
                      fill="#ffffff"
                      opacity={pAlpha * 0.95}
                      filter="drop-shadow(0 0 8px #38bdf8)"
                    />
                  );
                } else {
                  py += dt * dt * 0.35;
                  particles.push(
                    <ellipse
                      key={`p-${i}`}
                      cx={px}
                      cy={py}
                      rx={pSize * 1.5}
                      ry={pSize}
                      fill="#38bdf8"
                      opacity={pAlpha * 0.85}
                      filter="drop-shadow(0 0 6px rgba(56, 189, 248, 0.9))"
                    />
                  );
                }
              }
            }
            return <g>{particles}</g>;
          })()}

          {/* E. Dual-Character Fatality Spritesheet (Dynamic per defeated Sovereign House) */}
          <g transform={nigromanteShouldFlip ? 'scale(-1, 1)' : undefined}>
            <g clipPath="url(#nigromante-frame-clip)">
              <image
                href={getNigromanteFatality(clash.targetHouse)}
                xlinkHref={getNigromanteFatality(clash.targetHouse)}
                x={-NIGROMANTE_HALF_WIDTH - frameIndex * NIGROMANTE_RENDER_WIDTH}
                y={-NIGROMANTE_HALF_HEIGHT}
                width={NIGROMANTE_RENDER_WIDTH * NIGROMANTE_FRAMES}
                height={NIGROMANTE_RENDER_HEIGHT}
                style={{
                  opacity: 1,
                  imageRendering: 'auto',
                  filter:
                    'drop-shadow(0 0 14px rgba(16, 185, 129, 0.85)) drop-shadow(0 0 28px rgba(168, 85, 247, 0.6)) drop-shadow(0 8px 18px rgba(0, 0, 0, 0.98)) contrast(1.1) brightness(1.08)',
                }}
              />
            </g>
          </g>
        </g>
      )}

      {/* 8C. CINEMATIC EXECUTION FATALITY: DUAL-CHARACTER FINISHER (EXPLORADOR VS SOBERANO) */}
      {attackerType === 'EX' && isFatal && (
        <g transform={`translate(${sovereignPixel ? sovereignPixel.x : targetX}, ${sovereignPixel ? sovereignPixel.y : targetY})`}>
          {/* A. Celestial Eclipse Void: clears backdrop around the confrontation */}
          <ellipse
            cx="0"
            cy="0"
            rx="230"
            ry="140"
            fill="url(#fatality-backdrop-aura)"
            opacity={frameIndex < 4 ? 0.6 + frameIndex * 0.1 : frameIndex > 25 ? (29 - frameIndex) * 0.2 : 0.98}
          />

          {/* B. House Elemental Energy / Shattered Shards during strike impact (Frames 14-24) */}
          {clash.targetHouse && frameIndex >= 14 && frameIndex <= 24 && (
            <g transform={exploradorShouldFlip ? 'translate(-80, 0)' : 'translate(80, 0)'}>
              {[0, 45, 90, 135, 180, 225, 270, 315].map((angle, sIdx) => {
                const dist = (frameIndex - 13) * 12;
                const rad = (angle * Math.PI) / 180;
                const sx = Math.cos(rad) * dist;
                const sy = Math.sin(rad) * dist * 0.7;
                const shardSize = Math.max(3, 14 - (frameIndex - 13));
                return (
                  <polygon
                    key={sIdx}
                    points={`${sx},${sy - shardSize} ${sx + shardSize},${sy + shardSize} ${sx - shardSize},${sy + shardSize}`}
                    fill={SOVEREIGN_THEMES[clash.targetHouse!]?.accent ?? '#f59e0b'}
                    opacity={Math.max(0, 1 - (frameIndex - 13) * 0.09)}
                    filter={`drop-shadow(0 0 12px ${SOVEREIGN_THEMES[clash.targetHouse!]?.glow ?? 'rgba(239,68,68,0.95)'})`}
                  />
                );
              })}
            </g>
          )}

          {/* C. Angelic Solar / Celestial Halo Rune Ring on ground */}
          <g opacity={frameIndex < 4 ? frameIndex * 0.25 : frameIndex > 26 ? (29 - frameIndex) * 0.3 : 0.95}>
            <ellipse
              cx="0"
              cy="76"
              rx="150"
              ry="42"
              fill="none"
              stroke="#06b6d4"
              strokeWidth="2.8"
              strokeDasharray="12 8"
              filter="drop-shadow(0 0 16px rgba(6, 182, 212, 0.95))"
            />
            <ellipse
              cx="0"
              cy="76"
              rx="100"
              ry="28"
              fill="none"
              stroke="#facc15"
              strokeWidth="2.2"
              opacity="0.85"
              filter="drop-shadow(0 0 10px rgba(250, 204, 21, 0.9))"
            />
          </g>

          {/* D. Divine Radiance Climax Flash & Celestial Shockwaves (Frames 13-18) */}
          {frameIndex >= 13 && frameIndex <= 18 && (
            <g>
              <ellipse
                cx="0"
                cy="76"
                rx={frameIndex === 15 ? 170 : 130}
                ry={frameIndex === 15 ? 58 : 42}
                fill="none"
                stroke="#facc15"
                strokeWidth={frameIndex === 15 ? '5' : '3'}
                opacity={frameIndex === 15 ? 1 : 0.75}
                filter="drop-shadow(0 0 24px rgba(250, 204, 21, 1))"
              />
              <circle
                cx="0"
                cy="76"
                r={frameIndex === 15 ? 96 : 70}
                fill="none"
                stroke="#38bdf8"
                strokeWidth="3.5"
                opacity={frameIndex === 15 ? 0.95 : 0.65}
                filter="drop-shadow(0 0 18px rgba(56, 189, 248, 0.95))"
              />
            </g>
          )}

          {/* G. Elemental Board Dispersion Particles (Frames 13-28) */}
          {frameIndex >= 13 && frameIndex <= 28 && (() => {
            const dt = frameIndex - 13;
            const houseType = clash.targetHouse ?? 'green';
            const PARTICLE_COUNT = 80;
            const particles: React.ReactNode[] = [];

            for (let i = 0; i < PARTICLE_COUNT; i++) {
              const angle = ((i * 137.5 + (i * 7) % 23) * Math.PI) / 180;
              const speed = 6 + ((i * 17) % 15) * 1.6;
              const drag = 0.94;
              const expansion = (1 - Math.pow(drag, dt)) / (1 - drag);
              let px = Math.cos(angle) * speed * expansion;
              let py = Math.sin(angle) * speed * expansion * 0.75;
              const pAlpha = Math.max(0, 1 - dt / 16);
              const pSize = Math.max(1.8, 3.8 - dt * 0.12);

              if (houseType === 'red') {
                py -= dt * dt * 0.35 + dt * 1.2;
                const emberColor = i % 3 === 0 ? '#fde047' : i % 3 === 1 ? '#f97316' : '#ef4444';
                particles.push(
                  <circle
                    key={`p-${i}`}
                    cx={px}
                    cy={py}
                    r={pSize}
                    fill={emberColor}
                    opacity={pAlpha}
                    filter="drop-shadow(0 0 4px #f97316)"
                  />
                );
              } else if (houseType === 'amber') {
                py += dt * dt * 0.28;
                px += Math.sin(dt * 0.6 + i) * 16;
                const isShard = i % 3 === 0;
                const ashColor = isShard ? '#f59e0b' : i % 2 === 0 ? '#78716c' : '#292524';
                particles.push(
                  <polygon
                    key={`p-${i}`}
                    points={`${px},${py - pSize * 1.8} ${px + pSize * 1.2},${py + pSize * 1.2} ${px - pSize * 1.2},${py + pSize * 1.2}`}
                    fill={ashColor}
                    opacity={pAlpha * 0.9}
                    filter={isShard ? 'drop-shadow(0 0 10px rgba(245, 158, 11, 0.9))' : undefined}
                  />
                );
              } else if (houseType === 'green') {
                const spinAngle = angle + dt * 0.35;
                const radius = speed * expansion + Math.sin(dt * 0.4 + i) * 18;
                px = Math.cos(spinAngle) * radius;
                py = Math.sin(spinAngle) * radius * 0.6 + dt * dt * 0.15;
                const leafColor = i % 4 === 0 ? '#15803d' : i % 4 === 1 ? '#d97706' : i % 4 === 2 ? '#b45309' : '#78350f';
                particles.push(
                  <ellipse
                    key={`p-${i}`}
                    cx={px}
                    cy={py}
                    rx={pSize * 2.4}
                    ry={pSize * 1.1}
                    fill={leafColor}
                    opacity={pAlpha * 0.95}
                    transform={`rotate(${i * 60 + dt * 18}, ${px}, ${py})`}
                    filter="drop-shadow(0 0 3px rgba(180, 83, 9, 0.6))"
                  />
                );
              } else {
                const isSnowflake = i % 2 === 0;
                if (isSnowflake) {
                  py += dt * dt * 0.09 + dt * 0.8;
                  px += Math.sin(dt * 0.5 + i * 2) * 12;
                  particles.push(
                    <circle
                      key={`p-${i}`}
                      cx={px}
                      cy={py}
                      r={pSize * 1.1}
                      fill="#ffffff"
                      opacity={pAlpha * 0.95}
                      filter="drop-shadow(0 0 8px #38bdf8)"
                    />
                  );
                } else {
                  py += dt * dt * 0.35;
                  particles.push(
                    <ellipse
                      key={`p-${i}`}
                      cx={px}
                      cy={py}
                      rx={pSize * 1.5}
                      ry={pSize}
                      fill="#38bdf8"
                      opacity={pAlpha * 0.85}
                      filter="drop-shadow(0 0 6px rgba(56, 189, 248, 0.9))"
                    />
                  );
                }
              }
            }
            return <g>{particles}</g>;
          })()}

          {/* E. Dual-Character Fatality Spritesheet (Dynamic per defeated Sovereign House) */}
          <g transform={exploradorShouldFlip ? 'scale(-1, 1)' : undefined} mask="url(#explorador-fatality-mask)">
            <g clipPath="url(#explorador-frame-clip)">
              <image
                href={getExploradorFatality(clash.targetHouse)}
                xlinkHref={getExploradorFatality(clash.targetHouse)}
                x={-EXPLORADOR_HALF_WIDTH - frameIndex * EXPLORADOR_RENDER_WIDTH}
                y={-EXPLORADOR_HALF_HEIGHT}
                width={EXPLORADOR_RENDER_WIDTH * EXPLORADOR_FRAMES}
                height={EXPLORADOR_RENDER_HEIGHT}
                style={{
                  opacity: 1,
                  imageRendering: 'auto',
                  filter:
                    'drop-shadow(0 0 16px rgba(250, 204, 21, 0.85)) drop-shadow(0 0 28px rgba(6, 182, 212, 0.6)) drop-shadow(0 8px 18px rgba(0, 0, 0, 0.98)) contrast(1.08) brightness(1.05)',
                }}
              />
            </g>
          </g>

          {/* F. Infinite Celestial Beam Corona & Top Dissipation (Frames 12-24 for Green House) */}
          {clash.targetHouse === 'green' && frameIndex >= 12 && frameIndex <= 24 && (
            <g transform={exploradorShouldFlip ? 'scale(-1, 1)' : undefined}>
              <ellipse
                cx={20}
                cy={-EXPLORADOR_HALF_HEIGHT}
                rx={frameIndex >= 14 && frameIndex <= 20 ? 88 : 65}
                ry={frameIndex >= 14 && frameIndex <= 20 ? 32 : 22}
                fill="url(#celestial-beam-flare-grad)"
                filter="drop-shadow(0 0 28px rgba(254, 240, 138, 1)) drop-shadow(0 0 14px rgba(56, 189, 248, 0.8))"
                opacity={frameIndex < 15 ? (frameIndex - 11) * 0.25 : frameIndex > 21 ? (25 - frameIndex) * 0.25 : 0.95}
              />
            </g>
          )}


        </g>
      )}

      {/* 9. Kinetic Shockwave for other piece types awaiting their custom 12-frame strips */}
      {attackerType !== 'CZ' && attackerType !== 'EX' && attackerType !== 'BS' && attackerType !== 'GI' && attackerType !== 'HE' && attackerType !== 'NI' && (
        <g transform={`translate(${midX}, ${midY})`}>
          <circle cx="0" cy="0" r="48" fill="#020617" opacity="0.65" />
          <circle
            cx="0"
            cy="0"
            r={frameIndex < 6 ? 32 + frameIndex * 6 : 72}
            fill="none"
            stroke="#f59e0b"
            strokeWidth="3"
            opacity={frameIndex < 8 ? 0.85 : 0.3}
          />
        </g>
      )}
    </g>
  );
};
