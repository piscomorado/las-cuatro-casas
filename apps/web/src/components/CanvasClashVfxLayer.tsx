import React, { useEffect, useRef } from 'react';
import { House, PieceType, CellKey } from '@lcch/engine';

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
import { getCazadorFatality } from '../assets/vfx/fatality_cazador_b64';
import { getBestiaFatality } from '../assets/vfx/fatality_bestia_b64';
import { getGiganteFatality } from '../assets/vfx/fatality_gigante_b64';
import { SOVEREIGN_THEMES } from '../assets/vfx/sovereign_portraits_b64';
import {
  getCachedSpriteImage,
  getSpriteFrameRect,
  loadSpriteImage,
} from '../utils/vfxSpriteCache';

export interface BoardCellPixel {
  x: number;
  y: number;
  hasPiece: boolean;
}

export interface CanvasClashVfxLayerProps {
  clash: ComicClashEvent | null;
  pan: { x: number; y: number };
  zoom: number;
  boardCells: BoardCellPixel[];
  enabled: boolean;
  onAnimationEnd?: () => void;
}

const SPRITE_FRAMES = 30;
const SOURCE_FRAME_W = 540;
const SOURCE_FRAME_H = 304;

// Cinematic balanced timings (~3.0s combat, ~3.35s Gigante, ~4.15s Fatality)
// with readable wind-up, crisp strike arc, and fighting-game impact hitstop (Frames 13-17)
const STANDARD_COMBAT_DURATIONS = [
  84, 84, 86, 86, 88, 90, 92, 92,
  78, 76, 74, 72, 74,
  125, 170, 245, 190, 145,
  84, 84, 82, 82, 84, 86, 88,
  90, 94, 98, 104, 112,
];

const FATALITY_DURATIONS = [
  108, 108, 112, 112, 116, 118, 122, 124,
  96, 92, 88, 86, 90,
  175, 250, 360, 265, 195,
  110, 110, 108, 108, 114, 118, 124,
  130, 136, 144, 152, 165,
];

const GIGANTE_DURATIONS = [
  92, 92, 94, 96, 96, 98, 100, 102,
  84, 80, 78, 78, 82,
  145, 195, 275, 215, 160,
  90, 90, 88, 88, 92, 94, 96,
  100, 104, 108, 114, 122,
];

interface ElementalParticle {
  startX: number;
  startY: number;
  destX: number;
  destY: number;
  flightDuration: number;
  arcHeight: number;
  wobbleFreq: number;
  wobbleAmp: number;
  spinSpeed: number;
  restingAngle: number;
  scale: number;
  seed: number;
  thermalLift: number;
}

interface ParticleBurst {
  house: House;
  startTime: number;
  durationSec: number;
  fadeStartSec: number;
  particles: ElementalParticle[];
}

interface PieceStyleTheme {
  auraStops: [string, string, string, string];
  ringOuter: string;
  ringInner: string;
  shockOuter: string;
  shockInner: string;
  streakPrimary: string;
  streakSecondary?: string;
  spriteGlow: string;
  renderW: number;
  renderH: number;
  groundOffsetY: number;
}

const PIECE_THEMES: Record<string, PieceStyleTheme> = {
  CZ: {
    auraStops: ['rgba(3, 7, 18, 0.55)', 'rgba(15, 23, 42, 0.42)', 'rgba(245, 158, 11, 0.16)', 'rgba(0, 0, 0, 0)'],
    ringOuter: '#f59e0b',
    ringInner: '#fbbf24',
    shockOuter: '#38bdf8',
    shockInner: '#fbbf24',
    streakPrimary: '#f59e0b',
    spriteGlow: 'rgba(245, 158, 11, 0.85)',
    renderW: 412,
    renderH: 232,
    groundOffsetY: 84,
  },
  EX: {
    auraStops: ['rgba(2, 8, 23, 0.55)', 'rgba(8, 47, 73, 0.42)', 'rgba(6, 182, 212, 0.16)', 'rgba(0, 0, 0, 0)'],
    ringOuter: '#06b6d4',
    ringInner: '#fde047',
    shockOuter: '#06b6d4',
    shockInner: '#fde047',
    streakPrimary: '#fbbf24',
    streakSecondary: '#38bdf8',
    spriteGlow: 'rgba(250, 204, 21, 0.85)',
    renderW: 412,
    renderH: 232,
    groundOffsetY: 84,
  },
  BS: {
    auraStops: ['rgba(5, 1, 10, 0.55)', 'rgba(26, 5, 13, 0.42)', 'rgba(239, 68, 68, 0.18)', 'rgba(0, 0, 0, 0)'],
    ringOuter: '#ef4444',
    ringInner: '#f97316',
    shockOuter: '#ef4444',
    shockInner: '#f59e0b',
    streakPrimary: '#ef4444',
    streakSecondary: '#f59e0b',
    spriteGlow: 'rgba(239, 68, 68, 0.85)',
    renderW: 412,
    renderH: 232,
    groundOffsetY: 84,
  },
  GI: {
    auraStops: ['rgba(20, 11, 2, 0.58)', 'rgba(41, 21, 5, 0.45)', 'rgba(217, 119, 6, 0.2)', 'rgba(0, 0, 0, 0)'],
    ringOuter: '#d97706',
    ringInner: '#eab308',
    shockOuter: '#d97706',
    shockInner: '#fbbf24',
    streakPrimary: '#d97706',
    streakSecondary: '#fbbf24',
    spriteGlow: 'rgba(234, 179, 8, 0.85)',
    renderW: 480,
    renderH: 270,
    groundOffsetY: 98,
  },
  HE: {
    auraStops: ['rgba(8, 2, 20, 0.55)', 'rgba(30, 11, 54, 0.42)', 'rgba(168, 85, 247, 0.18)', 'rgba(0, 0, 0, 0)'],
    ringOuter: '#a855f7',
    ringInner: '#38bdf8',
    shockOuter: '#a855f7',
    shockInner: '#38bdf8',
    streakPrimary: '#eab308',
    streakSecondary: '#ef4444',
    spriteGlow: 'rgba(168, 85, 247, 0.85)',
    renderW: 412,
    renderH: 232,
    groundOffsetY: 84,
  },
  NI: {
    auraStops: ['rgba(2, 6, 23, 0.55)', 'rgba(15, 23, 42, 0.42)', 'rgba(16, 185, 129, 0.18)', 'rgba(0, 0, 0, 0)'],
    ringOuter: '#10b981',
    ringInner: '#a855f7',
    shockOuter: '#10b981',
    shockInner: '#a855f7',
    streakPrimary: '#10b981',
    streakSecondary: '#a855f7',
    spriteGlow: 'rgba(16, 185, 129, 0.85)',
    renderW: 412,
    renderH: 232,
    groundOffsetY: 84,
  },
  SO: {
    auraStops: ['rgba(15, 10, 2, 0.55)', 'rgba(40, 24, 4, 0.40)', 'rgba(250, 204, 21, 0.22)', 'rgba(0, 0, 0, 0)'],
    ringOuter: '#f59e0b',
    ringInner: '#fef08a',
    shockOuter: '#fbbf24',
    shockInner: '#ffffff',
    streakPrimary: '#facc15',
    streakSecondary: '#f59e0b',
    spriteGlow: 'rgba(250, 204, 21, 0.9)',
    renderW: 412,
    renderH: 232,
    groundOffsetY: 84,
  },
};

const HOUSE_BEAM_COLORS: Record<House, { core: string; mid: string; outer: string }> = {
  red: { core: 'rgba(255, 255, 255, 0.95)', mid: 'rgba(253, 224, 71, 0.85)', outer: 'rgba(239, 68, 68, 0.45)' },
  amber: { core: 'rgba(255, 255, 255, 0.95)', mid: 'rgba(251, 191, 36, 0.85)', outer: 'rgba(217, 119, 6, 0.45)' },
  green: { core: 'rgba(255, 255, 255, 0.95)', mid: 'rgba(254, 240, 138, 0.85)', outer: 'rgba(16, 185, 129, 0.45)' },
  blue: { core: 'rgba(255, 255, 255, 0.95)', mid: 'rgba(186, 230, 253, 0.85)', outer: 'rgba(56, 189, 248, 0.45)' },
};

function resolveSpriteUrl(clash: ComicClashEvent): string | null {
  const { attackerType, variation, toPixel, targetHouse } = clash;
  const isFatal = Boolean(clash.isFatal || clash.siegeCount === 6);

  if (isFatal && attackerType === 'NI') {
    return getNigromanteFatality(targetHouse);
  }
  if (isFatal && attackerType === 'EX') {
    return getExploradorFatality(targetHouse);
  }
  if (isFatal && attackerType === 'CZ') {
    return getCazadorFatality(targetHouse);
  }
  if (isFatal && attackerType === 'BS') {
    return getBestiaFatality(targetHouse);
  }
  if (isFatal && attackerType === 'GI') {
    return getGiganteFatality(targetHouse);
  }

  const v3 =
    (variation && variation <= 3 ? (variation as 1 | 2 | 3) : undefined) ??
    ((((Math.abs(Math.round(toPixel.x * 7 + toPixel.y * 13))) % 3) + 1) as 1 | 2 | 3);

  switch (attackerType) {
    case 'CZ':
      return v3 === 1 ? CAZADOR_VAR1_B64 : v3 === 2 ? CAZADOR_VAR2_B64 : CAZADOR_VAR3_B64;
    case 'EX':
      return v3 === 1 ? EXPLORADOR_VAR1_B64 : v3 === 2 ? EXPLORADOR_VAR2_B64 : EXPLORADOR_VAR3_B64;
    case 'BS':
      return v3 === 1 ? BESTIA_VAR1_B64 : v3 === 2 ? BESTIA_VAR2_B64 : BESTIA_VAR3_B64;
    case 'GI':
      return v3 === 1 ? GIGANTE_VAR1_B64 : v3 === 2 ? GIGANTE_VAR2_B64 : GIGANTE_VAR3_B64;
    case 'HE':
      return v3 === 1 ? HECHICERO_VAR1_B64 : v3 === 2 ? HECHICERO_VAR2_B64 : HECHICERO_VAR3_B64;
    case 'NI': {
      const v4 =
        (variation as 1 | 2 | 3 | 4 | undefined) ??
        ((((Math.abs(Math.round(toPixel.x * 7 + toPixel.y * 13))) % 4) + 1) as 1 | 2 | 3 | 4);
      return v4 === 1
        ? NIGROMANTE_VAR1_B64
        : v4 === 2
        ? NIGROMANTE_VAR2_B64
        : v4 === 3
        ? NIGROMANTE_VAR3_B64
        : NIGROMANTE_VAR4_B64;
    }
    default:
      return null;
  }
}

function createElementalBurst(
  house: House,
  originX: number,
  originY: number,
  boardCells: BoardCellPixel[],
  isFatal: boolean,
  now: number
): ParticleBurst {
  // Both Sovereign Clashes and Fatalities keep their elemental particles on the board for 10 full seconds!
  const count = isFatal ? 140 : 62;
  const durationSec = 10.0;
  const fadeStartSec = 6.5;

  const pieceCells = boardCells.filter((c) => c.hasPiece);
  const allCells = boardCells.length > 0 ? boardCells : [{ x: originX, y: originY, hasPiece: true }];

  // Sort cells by distance from impact so clashes hit nearby pieces & fatalities sweep the whole board
  const sortedPieceCells = [...pieceCells].sort(
    (a, b) => Math.hypot(a.x - originX, a.y - originY) - Math.hypot(b.x - originX, b.y - originY)
  );
  const sortedAllCells = [...allCells].sort(
    (a, b) => Math.hypot(a.x - originX, a.y - originY) - Math.hypot(b.x - originX, b.y - originY)
  );

  const particles: ElementalParticle[] = [];

  for (let i = 0; i < count; i++) {
    let destX: number;
    let destY: number;

    if (isFatal) {
      if (i < 60 && sortedPieceCells.length > 0) {
        // Land directly on the real pieces on the board!
        const cell = sortedPieceCells[i % sortedPieceCells.length];
        destX = cell.x + (Math.random() - 0.5) * 38;
        destY = cell.y + (Math.random() - 0.5) * 38;
      } else if (i < 115 && sortedAllCells.length > 0) {
        // Spread across all board hex tiles
        const cell = sortedAllCells[i % sortedAllCells.length];
        destX = cell.x + (Math.random() - 0.5) * 44;
        destY = cell.y + (Math.random() - 0.5) * 44;
      } else {
        // Wide surroundings around the board
        const angle = Math.random() * Math.PI * 2;
        const dist = 120 + Math.random() * 210;
        destX = originX + Math.cos(angle) * dist;
        destY = originY + Math.sin(angle) * dist * 0.78;
      }
    } else {
      // Sovereign Clash: spread across nearby pieces & surrounding hexes, lingering 10s for tension!
      const nearbyPieces = sortedPieceCells.slice(0, Math.min(8, sortedPieceCells.length));
      const nearbyCells = sortedAllCells.slice(0, Math.min(14, sortedAllCells.length));
      if (i < 26 && nearbyPieces.length > 0) {
        const cell = nearbyPieces[i % nearbyPieces.length];
        destX = cell.x + (Math.random() - 0.5) * 40;
        destY = cell.y + (Math.random() - 0.5) * 40;
      } else if (i < 50 && nearbyCells.length > 0) {
        const cell = nearbyCells[i % nearbyCells.length];
        destX = cell.x + (Math.random() - 0.5) * 44;
        destY = cell.y + (Math.random() - 0.5) * 44;
      } else {
        const angle = Math.random() * Math.PI * 2;
        const dist = 70 + Math.random() * 145;
        destX = originX + Math.cos(angle) * dist;
        destY = originY + Math.sin(angle) * dist * 0.75;
      }
    }

    // Spawn outward from the ground/impact perimeter ring behind the character's stance
    const spawnAngle = Math.random() * Math.PI * 2;
    const spawnRadius = isFatal ? 24 + Math.random() * 34 : 18 + Math.random() * 26;
    const startX = originX + Math.cos(spawnAngle) * spawnRadius;
    const startY = originY + 20 + Math.sin(spawnAngle) * (spawnRadius * 0.4);

    particles.push({
      startX,
      startY,
      destX,
      destY,
      flightDuration: isFatal ? 1.0 + Math.random() * 1.3 : 0.8 + Math.random() * 1.0,
      arcHeight: isFatal ? 35 + Math.random() * 75 : 28 + Math.random() * 52,
      wobbleFreq: 4 + Math.random() * 5,
      wobbleAmp: 5 + Math.random() * 10,
      spinSpeed: (Math.random() - 0.5) * 10,
      restingAngle: Math.random() * Math.PI * 2,
      scale: 0.65 + Math.random() * 0.35, // Delicate 5-9px scale relative to characters
      seed: i,
      thermalLift: 14 + Math.random() * 26,
    });
  }

  return {
    house,
    startTime: now,
    durationSec,
    fadeStartSec,
    particles,
  };
}

function drawParticleBurst(ctx: CanvasRenderingContext2D, burst: ParticleBurst, now: number): boolean {
  const elapsed = (now - burst.startTime) / 1000;
  if (elapsed >= burst.durationSec) return false;

  let globalAlpha = 0.94;
  if (elapsed > burst.fadeStartSec) {
    globalAlpha = 0.94 * (1 - (elapsed - burst.fadeStartSec) / (burst.durationSec - burst.fadeStartSec));
  }
  if (globalAlpha <= 0.01) return false;

  ctx.save();
  for (let i = 0; i < burst.particles.length; i++) {
    const p = burst.particles[i];
    let x: number;
    let y: number;
    let angle: number;
    let tumble = 1;

    if (elapsed < p.flightDuration) {
      const tNorm = elapsed / p.flightDuration;
      const ease = 1 - Math.pow(1 - tNorm, 3);
      x = p.startX + (p.destX - p.startX) * ease + Math.sin(elapsed * p.wobbleFreq) * p.wobbleAmp * (1 - tNorm);
      y = p.startY + (p.destY - p.startY) * ease - Math.sin(tNorm * Math.PI) * p.arcHeight;
      angle = elapsed * p.spinSpeed;
      tumble = Math.cos(elapsed * p.wobbleFreq * 1.5);
    } else {
      const landedTime = elapsed - p.flightDuration;
      x = p.destX + Math.sin(landedTime * 1.4 + p.seed) * 1.4;
      y = p.destY + Math.cos(landedTime * 1.2 + p.seed) * 1.1;
      angle = p.restingAngle + Math.sin(landedTime * 1.8 + p.seed) * 0.12;
      tumble = Math.cos(p.restingAngle);
    }

    ctx.globalAlpha = Math.max(0, Math.min(1, globalAlpha));

    if (burst.house === 'green') {
      // CASA VERDE: Delicate dry autumn & emerald leaves (5-9px)
      const leafLen = (6 + (p.seed % 4)) * p.scale;
      const leafWid = (3 + (p.seed % 2.5)) * p.scale;
      const leafColors = ['#15803d', '#16a34a', '#d97706', '#b45309', '#f59e0b', '#78350f', '#ea580c'];
      const leafColor = leafColors[p.seed % leafColors.length];

      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.scale(1, Math.max(0.22, Math.abs(tumble)));
      ctx.fillStyle = leafColor;
      ctx.beginPath();
      ctx.moveTo(-leafLen / 2, 0);
      ctx.bezierCurveTo(-leafLen / 4, -leafWid, leafLen / 4, -leafWid, leafLen / 2, 0);
      ctx.bezierCurveTo(leafLen / 4, leafWid, -leafLen / 4, leafWid, -leafLen / 2, 0);
      ctx.fill();

      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 0.6;
      ctx.globalAlpha = Math.min(1, globalAlpha * 0.7);
      ctx.beginPath();
      ctx.moveTo(-leafLen / 2 + 1.2, 0);
      ctx.lineTo(leafLen / 2 - 1.2, 0);
      ctx.stroke();
      ctx.restore();
    } else if (burst.house === 'red') {
      // CASA ROJA: Fire embers & sparks (2.5-5px)
      let emberY = y;
      if (p.seed % 2 === 0) {
        emberY -= elapsed * p.thermalLift * 0.45;
      }
      const size = (2.5 + (p.seed % 3)) * p.scale;

      ctx.save();
      ctx.translate(x, emberY);
      const grad = ctx.createRadialGradient(0, 0, 0.4, 0, 0, size * 1.4);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.3, '#fde047');
      grad.addColorStop(0.7, '#f97316');
      grad.addColorStop(1, 'rgba(239, 68, 68, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, size * 1.4, 0, Math.PI * 2);
      ctx.fill();

      if (elapsed < p.flightDuration) {
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(-Math.cos(angle) * size * 1.7, -Math.sin(angle) * size * 1.7);
        ctx.stroke();
      }
      ctx.restore();
    } else if (burst.house === 'blue') {
      // CASA AZUL: 6-point snow crystals & water droplets (3-6px)
      const isSnow = p.seed % 3 !== 0;
      if (isSnow) {
        const snowSize = (4 + (p.seed % 3)) * p.scale;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle);
        ctx.strokeStyle = '#e0f2fe';
        ctx.lineWidth = 0.9;
        for (let k = 0; k < 6; k++) {
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(0, snowSize);
          ctx.moveTo(0, snowSize * 0.55);
          ctx.lineTo(snowSize * 0.35, snowSize * 0.75);
          ctx.moveTo(0, snowSize * 0.55);
          ctx.lineTo(-snowSize * 0.35, snowSize * 0.75);
          ctx.stroke();
          ctx.rotate(Math.PI / 3);
        }
        ctx.restore();
      } else {
        const dropR = (2 + (p.seed % 2)) * p.scale;
        ctx.save();
        ctx.translate(x, y);
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.arc(0, 0, dropR, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(-dropR * 0.3, -dropR * 0.3, dropR * 0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    } else {
      // CASA ÁMBAR / NARANJA: Volcanic ash flakes & golden solar stone shards (3-5.5px)
      const isShard = p.seed % 3 === 0;
      const shardSize = (3.5 + (p.seed % 3)) * p.scale;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      if (isShard) {
        ctx.fillStyle = p.seed % 2 === 0 ? '#f59e0b' : '#fbbf24';
        ctx.beginPath();
        ctx.moveTo(0, -shardSize);
        ctx.lineTo(shardSize * 0.8, shardSize * 0.8);
        ctx.lineTo(-shardSize * 0.8, shardSize * 0.8);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.fillStyle = p.seed % 2 === 0 ? '#78716c' : '#292524';
        ctx.fillRect(-shardSize * 0.65, -shardSize * 0.4, shardSize * 1.3, shardSize * 0.8);
      }
      ctx.restore();
    }
  }
  ctx.restore();

  return true;
}

interface ActiveClashState {
  clash: ComicClashEvent;
  spriteUrl: string | null;
  spriteImg: HTMLImageElement | null;
  frameIndex: number;
  lastFrameTime: number;
  durations: number[];
  burstTriggered: boolean;
  fadeOutStartTime: number | null; // Smooth 380ms continuous dissolve after final frame!
  ended: boolean;
}

export const CanvasClashVfxLayer: React.FC<CanvasClashVfxLayerProps> = ({
  clash,
  pan,
  zoom,
  boardCells,
  enabled,
  onAnimationEnd,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const scratchCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const particleCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const panRef = useRef(pan);
  const zoomRef = useRef(zoom);
  const boardCellsRef = useRef(boardCells);
  const onAnimationEndRef = useRef(onAnimationEnd);

  panRef.current = pan;
  zoomRef.current = zoom;
  boardCellsRef.current = boardCells;
  onAnimationEndRef.current = onAnimationEnd;

  const activeClashRef = useRef<ActiveClashState | null>(null);
  const burstsRef = useRef<ParticleBurst[]>([]);
  const rafIdRef = useRef<number | null>(null);
  const sizeRef = useRef<{ w: number; h: number; dpr: number }>({ w: 0, h: 0, dpr: 1 });

  // Sync canvas physical backing store using layout clientWidth/clientHeight
  // (NEVER getBoundingClientRect, which fluctuates during CSS animate-comic-shake and wipes the canvas!)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const parent = canvas.parentElement;
    if (!parent) return;

    const updateSize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.round(parent.clientWidth));
      const h = Math.max(1, Math.round(parent.clientHeight));
      const targetW = Math.round(w * dpr);
      const targetH = Math.round(h * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
      sizeRef.current = { w, h, dpr };
    };

    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(parent);
    window.addEventListener('resize', updateSize);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', updateSize);
    };
  }, []);

  // Ensure the RAF render loop is running whenever there's an active clash or active particle bursts
  const ensureLoop = () => {
    if (rafIdRef.current !== null) return;

    const renderFrame = (now: number) => {
      const canvas = canvasRef.current;
      const active = activeClashRef.current;
      const bursts = burstsRef.current;

      if (!canvas) {
        rafIdRef.current = null;
        return;
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        rafIdRef.current = null;
        return;
      }

      const { w, h, dpr } = sizeRef.current;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      // Advance active clash animation frames with smooth end fade-out tail (460ms combat / 520ms fatality)
      const FADE_OUT_TAIL_MS = active?.clash?.isFatal || active?.clash?.siegeCount === 6 ? 520 : 460;
      if (active && !active.ended) {
        if (active.fadeOutStartTime !== null) {
          if (now - active.fadeOutStartTime >= FADE_OUT_TAIL_MS) {
            active.ended = true;
            activeClashRef.current = null;
            if (onAnimationEndRef.current) {
              onAnimationEndRef.current();
            }
          }
        } else {
          // If sprite is still downloading on a slow mobile network, wait briefly up to 1500ms before advancing past frame 0
          const waitElapsed = now - active.lastFrameTime;
          const canAdvance = !active.spriteUrl || active.spriteImg !== null || waitElapsed > 1500;

          if (canAdvance) {
            const currentDur = active.durations[active.frameIndex] ?? 65;
            if (waitElapsed >= currentDur) {
              if (active.frameIndex < active.durations.length - 1) {
                active.frameIndex += 1;
                active.lastFrameTime = now;
              } else {
                // Begin smooth fade-out tail instead of abruptly cutting off on Frame 29!
                active.fadeOutStartTime = now;
              }
            }
          }
        }

        // Trigger elemental particles on impact frame (Frame 13, or Frame 6 for 12-frame SO shockwave)
        const triggerFrame = active.durations.length >= 20 ? 13 : 5;
        if (!active.burstTriggered && active.frameIndex >= triggerFrame) {
          active.burstTriggered = true;
          const c = active.clash;
          const isFatal = Boolean(c.isFatal || c.siegeCount === 6);
          const originX = isFatal && c.sovereignPixel
            ? c.sovereignPixel.x
            : ((c.sovereignPixel ? c.sovereignPixel.x : c.toPixel.x) + c.toPixel.x) / 2;
          const originY = isFatal && c.sovereignPixel
            ? c.sovereignPixel.y
            : ((c.sovereignPixel ? c.sovereignPixel.y : c.toPixel.y) + c.toPixel.y) / 2;
          const particleHouse: House = c.targetHouse ?? c.attackerHouse;

          burstsRef.current.push(
            createElementalBurst(particleHouse, originX, originY, boardCellsRef.current, isFatal, now)
          );
        }
      }

      // Compute smooth continuous fade envelope (smooth fade-in + gradual dissolve at end of every move & fatality)
      let clashEnvelopeAlpha = 1.0;
      if (activeClashRef.current && !activeClashRef.current.ended) {
        const a = activeClashRef.current;
        const totalFrames = a.durations.length;
        if (a.fadeOutStartTime !== null) {
          const tailProgress = Math.min(1, Math.max(0, (now - a.fadeOutStartTime) / FADE_OUT_TAIL_MS));
          // Smooth quadratic ease-out dissolve from 0.45 -> 0.0 during the 380ms tail
          clashEnvelopeAlpha = 0.45 * Math.pow(1 - tailProgress, 1.6);
        } else if (a.frameIndex <= 2) {
          // Gentle fade-in across first 3 frames
          clashEnvelopeAlpha = 0.35 + (a.frameIndex / 2) * 0.65;
        } else if (totalFrames >= 20 && a.frameIndex >= totalFrames - 5) {
          // Gradual pre-dissolve across final 5 frames (1.0 -> 0.45) leading seamlessly into the 380ms fade tail
          const p = (a.frameIndex - (totalFrames - 5)) / 5;
          clashEnvelopeAlpha = 1.0 - p * 0.55;
        }
      }

      // Apply exact HexBoard pan & zoom transform
      ctx.save();
      ctx.translate(panRef.current.x, panRef.current.y);
      ctx.scale(zoomRef.current, zoomRef.current);

      const curActive = activeClashRef.current;
      const curClash = curActive && !curActive.ended ? curActive.clash : null;
      const frameIdx = curActive ? curActive.frameIndex : 0;

      // =========================================================================
      // LAYER 1: BACKDROP AURA, KINETIC STREAKS & FLOOR RUNE RINGS (Under Particles & Hero)
      // =========================================================================
      if (curClash) {
        const { attackerType, fromPixel, toPixel, sovereignPixel } = curClash;
        const isFatal = Boolean(curClash.isFatal || curClash.siegeCount === 6);
        const targetX = sovereignPixel ? sovereignPixel.x : toPixel.x;
        const targetY = sovereignPixel ? sovereignPixel.y : toPixel.y;
        const midX = (toPixel.x + targetX) / 2;
        const midY = (toPixel.y + targetY) / 2;
        const centerX = isFatal && sovereignPixel ? sovereignPixel.x : midX;
        const centerY = isFatal && sovereignPixel ? sovereignPixel.y : midY;

        const theme = PIECE_THEMES[attackerType] ?? PIECE_THEMES.CZ;

        const giganteOffsetY =
          attackerType === 'GI'
            ? curClash.stackAction === 'climb'
              ? frameIdx < 14
                ? -Math.round((frameIdx / 14) * 14)
                : -14
              : curClash.stackAction === 'descend'
              ? frameIdx < 14
                ? -Math.round(14 * (1 - frameIdx / 14))
                : 0
              : 0
            : 0;

        // 1A. Kinetic origin streak (Frames 0-7)
        if (fromPixel && frameIdx < 8) {
          ctx.save();
          ctx.strokeStyle = theme.streakPrimary;
          ctx.lineWidth = attackerType === 'GI' ? 4 : 3.5;
          ctx.lineCap = 'round';
          ctx.setLineDash([14, 7]);
          ctx.globalAlpha = frameIdx < 3 ? 0.88 : 0.45;
          ctx.beginPath();
          ctx.moveTo(fromPixel.x, fromPixel.y);
          ctx.lineTo(midX, midY);
          ctx.stroke();

          if (theme.streakSecondary) {
            ctx.strokeStyle = theme.streakSecondary;
            ctx.lineWidth = 1.8;
            ctx.setLineDash([6, 6]);
            ctx.globalAlpha = 0.65;
            ctx.beginPath();
            ctx.moveTo(fromPixel.x, fromPixel.y);
            ctx.lineTo(midX, midY);
            ctx.stroke();
          }
          ctx.restore();
        }

        // 1B. Soft Translucent Theatrical Aura (keeps board hexes & tokens readable, fades smoothly!)
        ctx.save();
        const auraRx = isFatal ? 225 : attackerType === 'GI' ? 210 : 180;
        const auraRy = isFatal ? 135 : attackerType === 'GI' ? 130 : 112;
        ctx.globalAlpha = Math.max(0, 0.9 * clashEnvelopeAlpha);
        ctx.translate(centerX, centerY + giganteOffsetY);
        const auraGrad = ctx.createRadialGradient(0, 0, 18, 0, 0, auraRx);
        auraGrad.addColorStop(0, theme.auraStops[0]);
        auraGrad.addColorStop(0.45, theme.auraStops[1]);
        auraGrad.addColorStop(0.78, theme.auraStops[2]);
        auraGrad.addColorStop(1, theme.auraStops[3]);
        ctx.fillStyle = auraGrad;
        ctx.beginPath();
        ctx.ellipse(0, 0, auraRx, auraRy, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // 1C. Floor Rune Rings & Climax Ground Shockwaves
        ctx.save();
        const groundY = centerY + giganteOffsetY + (isFatal ? 76 : theme.groundOffsetY);
        const runeAlpha = 0.9 * clashEnvelopeAlpha;
        ctx.globalAlpha = Math.max(0, runeAlpha);
        ctx.translate(centerX, groundY);

        const outerRx = isFatal ? 150 : attackerType === 'GI' ? 140 : 120;
        const outerRy = isFatal ? 42 : attackerType === 'GI' ? 40 : 34;
        ctx.strokeStyle = theme.ringOuter;
        ctx.lineWidth = isFatal ? 2.8 : 2.2;
        ctx.setLineDash([12, 7]);
        ctx.beginPath();
        ctx.ellipse(0, 0, outerRx, outerRy, 0, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = theme.ringInner;
        ctx.lineWidth = isFatal ? 2.2 : 1.8;
        ctx.setLineDash([]);
        ctx.globalAlpha = Math.max(0, runeAlpha * 0.85);
        ctx.beginPath();
        ctx.ellipse(0, 0, outerRx * 0.66, outerRy * 0.66, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Climax shockwave rings (Frames 13-18)
        if (frameIdx >= 13 && frameIdx <= 18) {
          const expand = (frameIdx - 13) * 10;
          ctx.strokeStyle = theme.shockOuter;
          ctx.lineWidth = frameIdx === 15 ? 4.2 : 2.5;
          ctx.globalAlpha = frameIdx === 15 ? 0.96 : 0.65;
          ctx.beginPath();
          ctx.ellipse(0, 0, outerRx + expand, outerRy + expand * 0.3, 0, 0, Math.PI * 2);
          ctx.stroke();

          ctx.strokeStyle = theme.shockInner;
          ctx.lineWidth = frameIdx === 15 ? 3 : 2;
          ctx.globalAlpha = frameIdx === 15 ? 0.9 : 0.55;
          ctx.beginPath();
          ctx.arc(0, 0, (isFatal ? 72 : 52) + expand * 0.45, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();

        // 1D. Fatality Vertical Celestial Light Ray (Frames 12-24, BEHIND character & particles,
        // rendered as a smooth vertical elliptical gradient so it NEVER cuts off as a rectangle!)
        if (isFatal && frameIdx >= 12 && frameIdx <= 24) {
          const beamHouse: House = curClash.targetHouse ?? curClash.attackerHouse;
          const beamPalette = HOUSE_BEAM_COLORS[beamHouse];
          const progress =
            frameIdx < 15 ? (frameIdx - 11) * 0.25 : frameIdx > 21 ? (25 - frameIdx) * 0.25 : 0.95;
          const beamW = frameIdx >= 14 && frameIdx <= 19 ? 84 : 52;

          ctx.save();
          ctx.globalCompositeOperation = 'screen';
          ctx.globalAlpha = Math.max(0, progress * 0.78 * clashEnvelopeAlpha);

          // Tall smooth vertical light pillar (fades smoothly to 0 on top, bottom, left & right)
          ctx.save();
          ctx.translate(centerX, centerY - 75);
          ctx.scale(beamW, 220);
          const pillarGrad = ctx.createRadialGradient(0, 0, 0.04, 0, 0, 1);
          pillarGrad.addColorStop(0, beamPalette.core);
          pillarGrad.addColorStop(0.28, beamPalette.mid);
          pillarGrad.addColorStop(0.65, beamPalette.outer);
          pillarGrad.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = pillarGrad;
          ctx.beginPath();
          ctx.arc(0, 0, 1, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          // Soft celestial corona flare
          const coronaGrad = ctx.createRadialGradient(centerX, centerY - 95, 6, centerX, centerY - 95, 110);
          coronaGrad.addColorStop(0, beamPalette.core);
          coronaGrad.addColorStop(0.3, beamPalette.mid);
          coronaGrad.addColorStop(0.65, beamPalette.outer);
          coronaGrad.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = coronaGrad;
          ctx.beginPath();
          ctx.ellipse(centerX, centerY - 95, 110, 52, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      // =========================================================================
      // PREPARE ACTIVE CHARACTER FRAME (Needed for silhouette occlusion of Layer 2 particles!)
      // =========================================================================
      let charRenderInfo: {
        drawSource: CanvasImageSource;
        drawSx: number;
        drawSy: number;
        drawSw: number;
        drawSh: number;
        centerX: number;
        centerY: number;
        giganteOffsetY: number;
        shouldFlip: boolean;
        theme: PieceStyleTheme;
        isFatal: boolean;
        midX: number;
        midY: number;
      } | null = null;

      if (curClash && curActive) {
        const { attackerType, fromPixel, toPixel, sovereignPixel } = curClash;
        const isFatal = Boolean(curClash.isFatal || curClash.siegeCount === 6);
        const targetX = sovereignPixel ? sovereignPixel.x : toPixel.x;
        const targetY = sovereignPixel ? sovereignPixel.y : toPixel.y;
        const midX = (toPixel.x + targetX) / 2;
        const midY = (toPixel.y + targetY) / 2;
        const centerX = isFatal && sovereignPixel ? sovereignPixel.x : midX;
        const centerY = isFatal && sovereignPixel ? sovereignPixel.y : midY;

        const shouldFlip = Boolean(
          (sovereignPixel && sovereignPixel.x < toPixel.x) ||
          (fromPixel && fromPixel.x > toPixel.x)
        );

        const theme = PIECE_THEMES[attackerType] ?? PIECE_THEMES.CZ;
        const giganteOffsetY =
          attackerType === 'GI'
            ? curClash.stackAction === 'climb'
              ? frameIdx < 14
                ? -Math.round((frameIdx / 14) * 14)
                : -14
              : curClash.stackAction === 'descend'
              ? frameIdx < 14
                ? -Math.round(14 * (1 - frameIdx / 14))
                : 0
              : 0
            : 0;

        const img = curActive.spriteImg;
        if (img && img.complete && img.naturalWidth > 0) {
          const { sx, sy, sw, sh } = getSpriteFrameRect(img, frameIdx, SOURCE_FRAME_W, SOURCE_FRAME_H);

          // Apply universal soft 4-edge feather on an isolated scratch canvas for ALL spritesheets
          // so weapons, beams, and wings NEVER look harshly cropped at frame boundaries!
          let drawSource: CanvasImageSource = img;
          let drawSx = sx;
          let drawSy = sy;
          let drawSw = sw;
          let drawSh = sh;

          if (!scratchCanvasRef.current) {
            const sc = document.createElement('canvas');
            sc.width = SOURCE_FRAME_W;
            sc.height = SOURCE_FRAME_H;
            scratchCanvasRef.current = sc;
          }
          const sc = scratchCanvasRef.current;
          const sctx = sc.getContext('2d');
          if (sctx) {
            sctx.clearRect(0, 0, SOURCE_FRAME_W, SOURCE_FRAME_H);
            sctx.drawImage(img, sx, sy, sw, sh, 0, 0, SOURCE_FRAME_W, SOURCE_FRAME_H);
            sctx.save();
            sctx.globalCompositeOperation = 'destination-out';

            // Top soft feather (38px for Fatalities/beams, 24px for combat moves)
            const topH = isFatal ? 38 : 24;
            const topGrad = sctx.createLinearGradient(0, 0, 0, topH);
            topGrad.addColorStop(0, 'rgba(0,0,0,1)');
            topGrad.addColorStop(0.45, 'rgba(0,0,0,0.45)');
            topGrad.addColorStop(1, 'rgba(0,0,0,0)');
            sctx.fillStyle = topGrad;
            sctx.fillRect(0, 0, SOURCE_FRAME_W, topH);

            // Bottom soft feather (18px)
            const botGrad = sctx.createLinearGradient(0, SOURCE_FRAME_H, 0, SOURCE_FRAME_H - 18);
            botGrad.addColorStop(0, 'rgba(0,0,0,1)');
            botGrad.addColorStop(1, 'rgba(0,0,0,0)');
            sctx.fillStyle = botGrad;
            sctx.fillRect(0, SOURCE_FRAME_H - 18, SOURCE_FRAME_W, 18);

            // Left & Right soft feather (24px each)
            const leftGrad = sctx.createLinearGradient(0, 0, 24, 0);
            leftGrad.addColorStop(0, 'rgba(0,0,0,1)');
            leftGrad.addColorStop(1, 'rgba(0,0,0,0)');
            sctx.fillStyle = leftGrad;
            sctx.fillRect(0, 0, 24, SOURCE_FRAME_H);

            const rightGrad = sctx.createLinearGradient(SOURCE_FRAME_W, 0, SOURCE_FRAME_W - 24, 0);
            rightGrad.addColorStop(0, 'rgba(0,0,0,1)');
            rightGrad.addColorStop(1, 'rgba(0,0,0,0)');
            sctx.fillStyle = rightGrad;
            sctx.fillRect(SOURCE_FRAME_W - 24, 0, 24, SOURCE_FRAME_H);

            sctx.restore();
            drawSource = sc;
            drawSx = 0;
            drawSy = 0;
            drawSw = SOURCE_FRAME_W;
            drawSh = SOURCE_FRAME_H;
          }

          charRenderInfo = {
            drawSource,
            drawSx,
            drawSy,
            drawSw,
            drawSh,
            centerX,
            centerY,
            giganteOffsetY,
            shouldFlip,
            theme,
            isFatal,
            midX,
            midY,
          };
        }
      }

      // Helper to draw Fatality shattering Sovereign shards (STRICTLY behind characters!)
      const drawFatalityShards = (targetCtx: CanvasRenderingContext2D) => {
        if (!curClash || !charRenderInfo || !charRenderInfo.isFatal || !curClash.targetHouse) return;
        if (frameIdx < 14 || frameIdx > 24) return;
        const accent = SOVEREIGN_THEMES[curClash.targetHouse]?.accent ?? '#f59e0b';
        const shardOriginX = charRenderInfo.centerX + (charRenderInfo.shouldFlip ? -72 : 72);
        targetCtx.save();
        targetCtx.fillStyle = accent;
        targetCtx.globalAlpha = Math.max(0, 1 - (frameIdx - 13) * 0.09);
        for (let sIdx = 0; sIdx < 8; sIdx++) {
          const rad = (sIdx * 45 * Math.PI) / 180;
          const dist = (frameIdx - 13) * 11;
          const sx = shardOriginX + Math.cos(rad) * dist;
          const sy = charRenderInfo.centerY + Math.sin(rad) * dist * 0.7;
          const sz = Math.max(2.5, 10 - (frameIdx - 13) * 0.75);
          targetCtx.beginPath();
          targetCtx.moveTo(sx, sy - sz);
          targetCtx.lineTo(sx + sz, sy + sz);
          targetCtx.lineTo(sx - sz, sy + sz);
          targetCtx.closePath();
          targetCtx.fill();
        }
        targetCtx.restore();
      };

      // =========================================================================
      // LAYER 2: PERSISTENT 10-SECOND ELEMENTAL BOARD PARTICLES & SHARDS
      // STRICTLY BEHIND CHARACTERS — with silhouette occlusion so ZERO particles
      // can ever bleed through semi-transparent wings, cloaks, or Fatality glows!
      // =========================================================================
      const hasFatalShards = Boolean(
        curClash && charRenderInfo?.isFatal && curClash.targetHouse && frameIdx >= 14 && frameIdx <= 24
      );
      const remainingBursts: ParticleBurst[] = [];

      if ((bursts.length > 0 || hasFatalShards) && charRenderInfo && clashEnvelopeAlpha > 0.02) {
        if (!particleCanvasRef.current) {
          particleCanvasRef.current = document.createElement('canvas');
        }
        const pCanvas = particleCanvasRef.current;
        if (pCanvas.width !== canvas.width || pCanvas.height !== canvas.height) {
          pCanvas.width = canvas.width;
          pCanvas.height = canvas.height;
        }
        const pctx = pCanvas.getContext('2d');
        if (pctx) {
          pctx.setTransform(1, 0, 0, 1, 0, 0);
          pctx.clearRect(0, 0, pCanvas.width, pCanvas.height);

          pctx.save();
          pctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          pctx.translate(panRef.current.x, panRef.current.y);
          pctx.scale(zoomRef.current, zoomRef.current);

          for (let i = 0; i < bursts.length; i++) {
            if (drawParticleBurst(pctx, bursts[i], now)) {
              remainingBursts.push(bursts[i]);
            }
          }
          drawFatalityShards(pctx);

          // Punch out the character's exact silhouette from the particle layer (2 passes)
          // so bright embers/snowflakes/shards NEVER shine through semi-transparent character pixels!
          pctx.save();
          pctx.translate(charRenderInfo.centerX, charRenderInfo.centerY + charRenderInfo.giganteOffsetY);
          if (charRenderInfo.shouldFlip) {
            pctx.scale(-1, 1);
          }
          pctx.globalCompositeOperation = 'destination-out';
          const occAlpha = Math.max(0, Math.min(1, clashEnvelopeAlpha * 1.15));
          pctx.globalAlpha = occAlpha;
          for (let pass = 0; pass < 2; pass++) {
            pctx.drawImage(
              charRenderInfo.drawSource,
              charRenderInfo.drawSx,
              charRenderInfo.drawSy,
              charRenderInfo.drawSw,
              charRenderInfo.drawSh,
              -charRenderInfo.theme.renderW / 2,
              -charRenderInfo.theme.renderH / 2,
              charRenderInfo.theme.renderW,
              charRenderInfo.theme.renderH
            );
          }
          pctx.restore();
          pctx.restore();

          // Composite occluded particle layer cleanly onto main canvas BEFORE drawing the character
          ctx.save();
          ctx.setTransform(1, 0, 0, 1, 0, 0);
          ctx.drawImage(pCanvas, 0, 0);
          ctx.restore();
        } else {
          for (let i = 0; i < bursts.length; i++) {
            if (drawParticleBurst(ctx, bursts[i], now)) {
              remainingBursts.push(bursts[i]);
            }
          }
          drawFatalityShards(ctx);
        }
      } else {
        for (let i = 0; i < bursts.length; i++) {
          if (drawParticleBurst(ctx, bursts[i], now)) {
            remainingBursts.push(bursts[i]);
          }
        }
        drawFatalityShards(ctx);
      }
      burstsRef.current = remainingBursts;

      // =========================================================================
      // LAYER 3: ACTION CHARACTER SPRITESHEET (ALWAYS 100% IN FRONT!)
      // =========================================================================
      if (curClash && curActive) {
        if (charRenderInfo) {
          ctx.save();
          ctx.translate(charRenderInfo.centerX, charRenderInfo.centerY + charRenderInfo.giganteOffsetY);
          if (charRenderInfo.shouldFlip) {
            ctx.scale(-1, 1);
          }
          // Smooth fade-in and gradual dissolve filter at the end of EVERY movement & fatality!
          ctx.globalAlpha = Math.max(0, Math.min(1, clashEnvelopeAlpha));
          // Subtle crisp glow without heavy mobile shadow raster stalls
          ctx.shadowColor = charRenderInfo.theme.spriteGlow;
          ctx.shadowBlur = 10;
          ctx.drawImage(
            charRenderInfo.drawSource,
            charRenderInfo.drawSx,
            charRenderInfo.drawSy,
            charRenderInfo.drawSw,
            charRenderInfo.drawSh,
            -charRenderInfo.theme.renderW / 2,
            -charRenderInfo.theme.renderH / 2,
            charRenderInfo.theme.renderW,
            charRenderInfo.theme.renderH
          );
          ctx.restore();
        } else if (!curActive.spriteUrl) {
          const targetX = curClash.sovereignPixel ? curClash.sovereignPixel.x : curClash.toPixel.x;
          const targetY = curClash.sovereignPixel ? curClash.sovereignPixel.y : curClash.toPixel.y;
          const midX = (curClash.toPixel.x + targetX) / 2;
          const midY = (curClash.toPixel.y + targetY) / 2;
          // Dedicated Sovereign Golden Clash Shockwave with smooth fade-out
          ctx.save();
          ctx.translate(midX, midY);
          ctx.globalAlpha = Math.max(0, clashEnvelopeAlpha);
          ctx.fillStyle = 'rgba(15, 10, 2, 0.45)';
          ctx.beginPath();
          ctx.arc(0, 0, 48, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#facc15';
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.arc(0, 0, frameIdx < 6 ? 32 + frameIdx * 7 : 76, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        if (curClash.attackerType === 'GI' && curClash.stackAction === 'climb' && frameIdx >= 10 && charRenderInfo) {
          ctx.save();
          ctx.translate(charRenderInfo.centerX, charRenderInfo.centerY + charRenderInfo.giganteOffsetY - 115);
          ctx.globalAlpha = frameIdx >= 14 ? 0.9 : 0.5;
          ctx.fillStyle = '#f59e0b';
          ctx.beginPath();
          ctx.moveTo(0, -8);
          ctx.lineTo(10, 6);
          ctx.lineTo(-10, 6);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      }

      ctx.restore();

      // Keep RAF loop alive ONLY while a clash OR any particle burst is active
      if ((activeClashRef.current && !activeClashRef.current.ended) || burstsRef.current.length > 0) {
        rafIdRef.current = requestAnimationFrame(renderFrame);
      } else {
        rafIdRef.current = null;
      }
    };

    rafIdRef.current = requestAnimationFrame(renderFrame);
  };

  // Start new clash animation when clash.id changes
  useEffect(() => {
    if (!enabled || !clash) {
      if (activeClashRef.current && !activeClashRef.current.ended) {
        activeClashRef.current.ended = true;
        activeClashRef.current = null;
        if (onAnimationEndRef.current) {
          onAnimationEndRef.current();
        }
      } else {
        activeClashRef.current = null;
      }
      return;
    }

    const isFatal = Boolean(clash.isFatal || clash.siegeCount === 6);
    const spriteUrl = resolveSpriteUrl(clash);
    const cachedImg = spriteUrl ? getCachedSpriteImage(spriteUrl) : null;

    const durations = isFatal
      ? FATALITY_DURATIONS
      : clash.attackerType === 'GI'
      ? GIGANTE_DURATIONS
      : spriteUrl
      ? STANDARD_COMBAT_DURATIONS
      : [70, 75, 80, 85, 95, 110, 240, 320, 210, 130, 110, 100];

    const stateObj: ActiveClashState = {
      clash,
      spriteUrl,
      spriteImg: cachedImg,
      frameIndex: 0,
      lastFrameTime: performance.now(),
      durations: durations.slice(0, spriteUrl ? SPRITE_FRAMES : durations.length),
      burstTriggered: false,
      fadeOutStartTime: null,
      ended: false,
    };

    activeClashRef.current = stateObj;

    let cancelled = false;
    if (spriteUrl && !cachedImg) {
      void loadSpriteImage(spriteUrl).then((loadedImg) => {
        if (cancelled || !loadedImg) return;
        if (activeClashRef.current === stateObj) {
          stateObj.spriteImg = loadedImg;
          // Reset timer on frame 0 so full animation plays cleanly once decoded!
          if (stateObj.frameIndex === 0) {
            stateObj.lastFrameTime = performance.now();
          }
          ensureLoop();
        }
      });
    }

    ensureLoop();

    return () => {
      cancelled = true;
    };
  }, [clash?.id, enabled]);

  // Cleanup RAF on unmount
  useEffect(() => {
    return () => {
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none absolute inset-0 w-full h-full z-20"
      aria-hidden="true"
    />
  );
};
