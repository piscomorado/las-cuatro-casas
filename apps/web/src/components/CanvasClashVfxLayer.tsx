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
import { getHechiceroFatality } from '../assets/vfx/fatality_hechicero_b64';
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
  if (isFatal && attackerType === 'HE') {
    return getHechiceroFatality(targetHouse);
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
  const count = isFatal ? 165 : 78;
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

function drawParticleBurst(
  ctx: CanvasRenderingContext2D,
  burst: ParticleBurst,
  now: number,
  mobileScale = 1
): boolean {
  const elapsed = (now - burst.startTime) / 1000;
  if (elapsed >= burst.durationSec) return false;

  let globalAlpha = 0.96;
  if (elapsed > burst.fadeStartSec) {
    globalAlpha = 0.96 * (1 - (elapsed - burst.fadeStartSec) / (burst.durationSec - burst.fadeStartSec));
  }
  if (globalAlpha <= 0.01) return false;

  ctx.save();
  for (let i = 0; i < burst.particles.length; i++) {
    const p = burst.particles[i];
    const pScale = p.scale * mobileScale;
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
      // CASA VERDE: Crisp dual-tone autumn/emerald leaves + luminous forest spores
      const isSpore = p.seed % 5 === 0;
      if (isSpore) {
        const sporeR = (2.4 + (p.seed % 2.2)) * pScale;
        ctx.save();
        ctx.translate(x, y - (elapsed < p.flightDuration ? 0 : Math.sin(elapsed * 2.5 + p.seed) * 2.5));
        const grad = ctx.createRadialGradient(0, 0, 0.3, 0, 0, sporeR * 2.1);
        grad.addColorStop(0, '#fef08a');
        grad.addColorStop(0.35, '#4ade80');
        grad.addColorStop(1, 'rgba(34, 197, 94, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, sporeR * 2.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else {
        const leafLen = (6.8 + (p.seed % 4)) * pScale;
        const leafWid = (3.4 + (p.seed % 2.6)) * pScale;
        const leafColors = ['#15803d', '#16a34a', '#22c55e', '#d97706', '#b45309', '#f59e0b', '#ea580c'];
        const leafColor = leafColors[p.seed % leafColors.length];

        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle);
        ctx.scale(1, Math.max(0.24, Math.abs(tumble)));
        ctx.fillStyle = leafColor;
        ctx.beginPath();
        ctx.moveTo(-leafLen / 2, 0);
        ctx.bezierCurveTo(-leafLen / 4, -leafWid, leafLen / 4, -leafWid, leafLen / 2, 0);
        ctx.bezierCurveTo(leafLen / 4, leafWid, -leafLen / 4, leafWid, -leafLen / 2, 0);
        ctx.fill();

        // Crisp golden-lime rim & central vein
        ctx.strokeStyle = 'rgba(254, 240, 138, 0.85)';
        ctx.lineWidth = 0.75 * mobileScale;
        ctx.beginPath();
        ctx.moveTo(-leafLen / 2 + 1.1, 0);
        ctx.lineTo(leafLen / 2 - 1.1, 0);
        ctx.stroke();
        ctx.restore();
      }
    } else if (burst.house === 'red') {
      // CASA ROJA: Multi-layered glowing fire embers, hot sparks & tapered streaks
      let emberY = y;
      if (p.seed % 2 === 0) {
        emberY -= elapsed * p.thermalLift * 0.48;
      }
      const pulse = 0.88 + 0.18 * Math.sin(elapsed * 8 + p.seed);
      const size = (2.8 + (p.seed % 3.2)) * pScale * pulse;

      ctx.save();
      ctx.translate(x, emberY);
      const grad = ctx.createRadialGradient(0, 0, 0.3, 0, 0, size * 1.9);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.26, '#fef08a');
      grad.addColorStop(0.58, '#f97316');
      grad.addColorStop(0.85, 'rgba(239, 68, 68, 0.35)');
      grad.addColorStop(1, 'rgba(239, 68, 68, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, size * 1.9, 0, Math.PI * 2);
      ctx.fill();

      if (elapsed < p.flightDuration) {
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 1.1 * mobileScale;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(-Math.cos(angle) * size * 2.4, -Math.sin(angle) * size * 2.4);
        ctx.stroke();
      }
      ctx.restore();
    } else if (burst.house === 'blue') {
      // CASA AZUL: Crisp 6-point snow crystals with frosty halo & gleaming water droplets
      const isSnow = p.seed % 3 !== 0;
      if (isSnow) {
        const snowSize = (4.5 + (p.seed % 3.2)) * pScale;
        ctx.save();
        ctx.translate(x, y);
        // Subtle frosty glint halo behind snowflake
        const frostGrad = ctx.createRadialGradient(0, 0, 0.4, 0, 0, snowSize * 1.55);
        frostGrad.addColorStop(0, 'rgba(224, 242, 254, 0.55)');
        frostGrad.addColorStop(0.6, 'rgba(56, 189, 248, 0.2)');
        frostGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = frostGrad;
        ctx.beginPath();
        ctx.arc(0, 0, snowSize * 1.55, 0, Math.PI * 2);
        ctx.fill();

        ctx.rotate(angle);
        ctx.strokeStyle = '#f0f9ff';
        ctx.lineWidth = 1.05 * mobileScale;
        ctx.lineCap = 'round';
        for (let k = 0; k < 6; k++) {
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(0, snowSize);
          ctx.moveTo(0, snowSize * 0.52);
          ctx.lineTo(snowSize * 0.36, snowSize * 0.76);
          ctx.moveTo(0, snowSize * 0.52);
          ctx.lineTo(-snowSize * 0.36, snowSize * 0.76);
          ctx.stroke();
          ctx.rotate(Math.PI / 3);
        }
        ctx.restore();
      } else {
        const dropR = (2.4 + (p.seed % 2.2)) * pScale;
        ctx.save();
        ctx.translate(x, y);
        const dropGrad = ctx.createRadialGradient(-dropR * 0.25, -dropR * 0.25, 0.2, 0, 0, dropR * 1.35);
        dropGrad.addColorStop(0, '#e0f2fe');
        dropGrad.addColorStop(0.5, '#38bdf8');
        dropGrad.addColorStop(1, 'rgba(2, 132, 199, 0.6)');
        ctx.fillStyle = dropGrad;
        ctx.beginPath();
        ctx.arc(0, 0, dropR * 1.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(-dropR * 0.32, -dropR * 0.32, dropR * 0.38, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    } else {
      // CASA ÁMBAR / NARANJA: Faceted golden solar shards with specular edge + magma sparks & ash
      const variant = p.seed % 4;
      const shardSize = (3.9 + (p.seed % 3.2)) * pScale;
      ctx.save();
      ctx.translate(x, y);
      if (variant === 0 || variant === 1) {
        ctx.rotate(angle);
        ctx.fillStyle = variant === 0 ? '#f59e0b' : '#fbbf24';
        ctx.beginPath();
        ctx.moveTo(0, -shardSize * 1.15);
        ctx.lineTo(shardSize * 0.85, shardSize * 0.75);
        ctx.lineTo(-shardSize * 0.85, shardSize * 0.75);
        ctx.closePath();
        ctx.fill();
        // Crisp bright golden specular edge
        ctx.strokeStyle = '#fef3c7';
        ctx.lineWidth = 0.75 * mobileScale;
        ctx.beginPath();
        ctx.moveTo(0, -shardSize * 1.15);
        ctx.lineTo(shardSize * 0.85, shardSize * 0.75);
        ctx.stroke();
      } else if (variant === 2) {
        // Glowing solar magma spark
        const grad = ctx.createRadialGradient(0, 0, 0.3, 0, 0, shardSize * 1.35);
        grad.addColorStop(0, '#fffbeb');
        grad.addColorStop(0.35, '#fbbf24');
        grad.addColorStop(0.75, 'rgba(217, 119, 6, 0.45)');
        grad.addColorStop(1, 'rgba(217, 119, 6, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, shardSize * 1.35, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.rotate(angle);
        ctx.fillStyle = p.seed % 2 === 0 ? '#78716c' : '#292524';
        ctx.fillRect(-shardSize * 0.7, -shardSize * 0.42, shardSize * 1.4, shardSize * 0.84);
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
      // Support full 3x Retina DPR on modern phones (2.25x more physical pixels than 2x cap!)
      const dpr = Math.min(window.devicePixelRatio || 1, 3);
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
    window.visualViewport?.addEventListener('resize', updateSize);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', updateSize);
      window.visualViewport?.removeEventListener('resize', updateSize);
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
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.clearRect(0, 0, w, h);

      // Mobile clarity boost: on narrow phone screens, preserve dramatic sprite & particle clarity
      // even when the user zooms out to see the whole board!
      const isMobileViewport = w < 640;
      const curZoom = zoomRef.current;
      const mobileClarityBoost = isMobileViewport
        ? Math.min(1.24, Math.max(1.0, 0.92 / Math.max(0.45, curZoom)))
        : 1.0;
      const particleMobileScale = isMobileViewport
        ? Math.min(1.28, Math.max(1.12, 0.95 / Math.max(0.5, curZoom)))
        : 1.0;

      // Advance active clash animation frames with smooth end fade-out tail (460ms combat / 520ms fatality)
      const FADE_OUT_TAIL_MS = active?.clash?.isFatal || active?.clash?.siegeCount === 6 ? 520 : 460;
      const isSpriteReady = Boolean(
        active &&
        (!active.spriteUrl ||
          (active.spriteImg !== null && active.spriteImg.complete && active.spriteImg.naturalWidth > 0))
      );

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
          const waitElapsed = now - active.lastFrameTime;
          if (!isSpriteReady) {
            // Wait cleanly for priority mobile sprite download — NEVER advance frames or fire ghost particles without the sprite!
            if (waitElapsed > 5500) {
              active.ended = true;
              activeClashRef.current = null;
              if (onAnimationEndRef.current) {
                onAnimationEndRef.current();
              }
            }
          } else {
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

        // Trigger elemental particles on impact frame ONLY when the sprite is actually loaded & visible!
        const triggerFrame = active.durations.length >= 20 ? 13 : 5;
        if (isSpriteReady && !active.burstTriggered && active.frameIndex >= triggerFrame) {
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
      const curClash = curActive && !curActive.ended && isSpriteReady ? curActive.clash : null;
      const frameIdx = curActive ? curActive.frameIndex : 0;

      // Mobile viewport fit helper: keeps 100% of the action-figure sprite & Fatality inside phone edges!
      const fitMobileVfxBox = (rawCenterX: number, rawCenterY: number, baseW: number, baseH: number) => {
        let drawW = baseW * mobileClarityBoost;
        let drawH = baseH * mobileClarityBoost;
        let cx = rawCenterX;
        let cy = rawCenterY;
        if (isMobileViewport && curZoom > 0.05) {
          const maxWorldW = (w * 0.94) / curZoom;
          if (drawW > maxWorldW) {
            const ratio = maxWorldW / drawW;
            drawW *= ratio;
            drawH *= ratio;
          }
          const panX = panRef.current.x;
          const panY = panRef.current.y;
          const halfScreenW = (drawW * curZoom) / 2;
          const halfScreenH = (drawH * curZoom) / 2;
          const screenX = cx * curZoom + panX;
          const screenY = cy * curZoom + panY;
          const minSX = Math.min(w / 2, halfScreenW + 6);
          const maxSX = Math.max(w / 2, w - halfScreenW - 6);
          const minSY = Math.min(h / 2, halfScreenH + 56);
          const maxSY = Math.max(h / 2, h - halfScreenH - 115);
          cx = (Math.max(minSX, Math.min(maxSX, screenX)) - panX) / curZoom;
          cy = (Math.max(minSY, Math.min(maxSY, screenY)) - panY) / curZoom;
        }
        return { cx, cy, drawW, drawH };
      };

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
        const rawCenterX = isFatal && sovereignPixel ? sovereignPixel.x : midX;
        const rawCenterY = isFatal && sovereignPixel ? sovereignPixel.y : midY;

        const theme = PIECE_THEMES[attackerType] ?? PIECE_THEMES.CZ;
        const fitted = fitMobileVfxBox(rawCenterX, rawCenterY, theme.renderW, theme.renderH);
        const centerX = fitted.cx;
        const centerY = fitted.cy;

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

        // 1A. Dual-pass glowing kinetic slash streak (Frames 0-7)
        if (fromPixel && frameIdx < 8) {
          const trailAlpha = frameIdx < 3 ? 0.92 : Math.max(0.18, 0.85 - (frameIdx - 2) * 0.14);
          const streakGrad = ctx.createLinearGradient(fromPixel.x, fromPixel.y, midX, midY);
          streakGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
          streakGrad.addColorStop(0.55, theme.streakPrimary);
          streakGrad.addColorStop(1, '#ffffff');

          ctx.save();
          // Outer soft energy glow
          ctx.strokeStyle = theme.streakPrimary;
          ctx.lineWidth = (attackerType === 'GI' ? 11 : 8.5) * mobileClarityBoost;
          ctx.lineCap = 'round';
          ctx.globalAlpha = trailAlpha * 0.35;
          ctx.beginPath();
          ctx.moveTo(fromPixel.x, fromPixel.y);
          ctx.lineTo(midX, midY);
          ctx.stroke();

          // Crisp primary kinetic slash
          ctx.strokeStyle = streakGrad;
          ctx.lineWidth = (attackerType === 'GI' ? 4.4 : 3.6) * mobileClarityBoost;
          ctx.setLineDash([16, 6]);
          ctx.globalAlpha = trailAlpha;
          ctx.beginPath();
          ctx.moveTo(fromPixel.x, fromPixel.y);
          ctx.lineTo(midX, midY);
          ctx.stroke();

          // Razor-sharp white-hot core
          ctx.strokeStyle = theme.streakSecondary ?? '#fef08a';
          ctx.lineWidth = 1.6 * mobileClarityBoost;
          ctx.setLineDash([8, 5]);
          ctx.globalAlpha = trailAlpha * 0.85;
          ctx.beginPath();
          ctx.moveTo(fromPixel.x, fromPixel.y);
          ctx.lineTo(midX, midY);
          ctx.stroke();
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

        // 1C. Floor Rune Rings, Rotating Arcane Ticks & Climax Ground Shockwaves
        ctx.save();
        const groundY = centerY + giganteOffsetY + (isFatal ? 76 : theme.groundOffsetY) * mobileClarityBoost;
        const runeAlpha = 0.92 * clashEnvelopeAlpha;
        ctx.globalAlpha = Math.max(0, runeAlpha);
        ctx.translate(centerX, groundY);

        const outerRx = (isFatal ? 150 : attackerType === 'GI' ? 140 : 120) * mobileClarityBoost;
        const outerRy = (isFatal ? 42 : attackerType === 'GI' ? 40 : 34) * mobileClarityBoost;
        ctx.strokeStyle = theme.ringOuter;
        ctx.lineWidth = isFatal ? 3.0 : 2.3;
        ctx.setLineDash([12, 7]);
        ctx.beginPath();
        ctx.ellipse(0, 0, outerRx, outerRy, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Crisp 3x-DPR rotating arcane rune ticks around the outer floor sigil
        ctx.setLineDash([]);
        ctx.strokeStyle = theme.ringInner;
        ctx.lineWidth = 1.6;
        ctx.globalAlpha = Math.max(0, runeAlpha * 0.78);
        const tickSpin = (now * 0.0009) % (Math.PI * 2);
        for (let t = 0; t < 12; t++) {
          const ang = tickSpin + (t * Math.PI * 2) / 12;
          const x1 = Math.cos(ang) * outerRx * 0.88;
          const y1 = Math.sin(ang) * outerRy * 0.88;
          const x2 = Math.cos(ang) * outerRx * 1.04;
          const y2 = Math.sin(ang) * outerRy * 1.04;
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();
        }

        ctx.strokeStyle = theme.ringInner;
        ctx.lineWidth = isFatal ? 2.4 : 1.9;
        ctx.globalAlpha = Math.max(0, runeAlpha * 0.88);
        ctx.beginPath();
        ctx.ellipse(0, 0, outerRx * 0.66, outerRy * 0.66, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Climax shockwave rings & crisp radial comic burst spikes (Frames 13-18)
        if (frameIdx >= 13 && frameIdx <= 18) {
          const expand = (frameIdx - 13) * 11 * mobileClarityBoost;
          ctx.strokeStyle = theme.shockOuter;
          ctx.lineWidth = frameIdx === 15 ? 4.4 : 2.6;
          ctx.globalAlpha = frameIdx === 15 ? 0.98 : 0.68;
          ctx.beginPath();
          ctx.ellipse(0, 0, outerRx + expand, outerRy + expand * 0.3, 0, 0, Math.PI * 2);
          ctx.stroke();

          ctx.strokeStyle = theme.shockInner;
          ctx.lineWidth = frameIdx === 15 ? 3.2 : 2.1;
          ctx.globalAlpha = frameIdx === 15 ? 0.92 : 0.58;
          ctx.beginPath();
          ctx.arc(0, 0, (isFatal ? 72 : 52) * mobileClarityBoost + expand * 0.45, 0, Math.PI * 2);
          ctx.stroke();

          // Crisp radial impact burst spikes behind the hero on hitstop frames
          if (frameIdx >= 14 && frameIdx <= 17) {
            const spikeAlpha = frameIdx === 15 ? 0.85 : 0.52;
            const spikeInner = (isFatal ? 46 : 34) * mobileClarityBoost;
            const spikeOuter = (isFatal ? 168 : 128) * mobileClarityBoost + expand * 0.4;
            ctx.strokeStyle = theme.shockInner;
            ctx.lineWidth = frameIdx === 15 ? 2.4 : 1.6;
            ctx.lineCap = 'round';
            ctx.globalAlpha = spikeAlpha;
            for (let rIdx = 0; rIdx < 10; rIdx++) {
              const ang = (rIdx * Math.PI * 2) / 10 + 0.18;
              ctx.beginPath();
              ctx.moveTo(Math.cos(ang) * spikeInner, Math.sin(ang) * spikeInner * 0.42);
              ctx.lineTo(Math.cos(ang) * spikeOuter, Math.sin(ang) * spikeOuter * 0.42);
              ctx.stroke();
            }
          }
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
        drawW: number;
        drawH: number;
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
        const rawCenterX = isFatal && sovereignPixel ? sovereignPixel.x : midX;
        const rawCenterY = isFatal && sovereignPixel ? sovereignPixel.y : midY;

        const shouldFlip = Boolean(
          (sovereignPixel && sovereignPixel.x < toPixel.x) ||
          (fromPixel && fromPixel.x > toPixel.x)
        );

        const theme = PIECE_THEMES[attackerType] ?? PIECE_THEMES.CZ;
        const fitted = fitMobileVfxBox(rawCenterX, rawCenterY, theme.renderW, theme.renderH);
        const centerX = fitted.cx;
        const centerY = fitted.cy;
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
            sctx.imageSmoothingEnabled = true;
            sctx.imageSmoothingQuality = 'high';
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
            drawW: fitted.drawW,
            drawH: fitted.drawH,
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
          pctx.imageSmoothingEnabled = true;
          pctx.imageSmoothingQuality = 'high';
          pctx.clearRect(0, 0, pCanvas.width, pCanvas.height);

          pctx.save();
          pctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          pctx.translate(panRef.current.x, panRef.current.y);
          pctx.scale(zoomRef.current, zoomRef.current);

          for (let i = 0; i < bursts.length; i++) {
            if (drawParticleBurst(pctx, bursts[i], now, particleMobileScale)) {
              remainingBursts.push(bursts[i]);
            }
          }
          drawFatalityShards(pctx);

          // Punch out the character's exact silhouette from the particle layer (2 passes)
          // so bright embers/snowflakes/shards NEVER shine through semi-transparent character pixels!
          const occW = charRenderInfo.drawW;
          const occH = charRenderInfo.drawH;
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
              -occW / 2,
              -occH / 2,
              occW,
              occH
            );
          }
          pctx.restore();
          pctx.restore();

          // Composite occluded particle layer cleanly onto main canvas BEFORE drawing the character
          ctx.save();
          ctx.setTransform(1, 0, 0, 1, 0, 0);
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(pCanvas, 0, 0);
          ctx.restore();
        } else {
          for (let i = 0; i < bursts.length; i++) {
            if (drawParticleBurst(ctx, bursts[i], now, particleMobileScale)) {
              remainingBursts.push(bursts[i]);
            }
          }
          drawFatalityShards(ctx);
        }
      } else {
        for (let i = 0; i < bursts.length; i++) {
          if (drawParticleBurst(ctx, bursts[i], now, particleMobileScale)) {
            remainingBursts.push(bursts[i]);
          }
        }
        drawFatalityShards(ctx);
      }
      burstsRef.current = remainingBursts;

      // =========================================================================
      // LAYER 3: ACTION CHARACTER SPRITESHEET (ALWAYS 100% IN FRONT, RAZOR-SHARP 3x DPR!)
      // =========================================================================
      if (curClash && curActive) {
        if (charRenderInfo) {
          const drawW = charRenderInfo.drawW;
          const drawH = charRenderInfo.drawH;

          ctx.save();
          ctx.translate(charRenderInfo.centerX, charRenderInfo.centerY + charRenderInfo.giganteOffsetY);

          // Crisp behind-sprite rim halo (replaces mobile-blurry ctx.shadowBlur so sprite pixels stay 100% razor-sharp!)
          ctx.save();
          ctx.globalCompositeOperation = 'screen';
          ctx.globalAlpha = Math.max(0, 0.34 * clashEnvelopeAlpha);
          const rimGrad = ctx.createRadialGradient(0, 0, drawH * 0.08, 0, 0, drawW * 0.44);
          rimGrad.addColorStop(0, charRenderInfo.theme.spriteGlow);
          rimGrad.addColorStop(0.65, charRenderInfo.theme.auraStops[2]);
          rimGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = rimGrad;
          ctx.beginPath();
          ctx.ellipse(0, 0, drawW * 0.44, drawH * 0.48, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          if (charRenderInfo.shouldFlip) {
            ctx.scale(-1, 1);
          }
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          // Smooth fade-in and gradual dissolve filter at the end of EVERY movement & fatality!
          ctx.globalAlpha = Math.max(0, Math.min(1, clashEnvelopeAlpha));
          ctx.drawImage(
            charRenderInfo.drawSource,
            charRenderInfo.drawSx,
            charRenderInfo.drawSy,
            charRenderInfo.drawSw,
            charRenderInfo.drawSh,
            -drawW / 2,
            -drawH / 2,
            drawW,
            drawH
          );

          // Subtle crisp screen-blended impact punch on hitstop climax frames (14-16)
          if (frameIdx >= 14 && frameIdx <= 16) {
            ctx.save();
            ctx.globalCompositeOperation = 'screen';
            ctx.globalAlpha = frameIdx === 15 ? 0.22 * clashEnvelopeAlpha : 0.11 * clashEnvelopeAlpha;
            ctx.drawImage(
              charRenderInfo.drawSource,
              charRenderInfo.drawSx,
              charRenderInfo.drawSy,
              charRenderInfo.drawSw,
              charRenderInfo.drawSh,
              -drawW / 2,
              -drawH / 2,
              drawW,
              drawH
            );
            ctx.restore();
          }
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
      void loadSpriteImage(spriteUrl, true).then((loadedImg) => {
        if (cancelled || !loadedImg) return;
        if (activeClashRef.current === stateObj) {
          stateObj.spriteImg = loadedImg;
          // Always start cleanly from frame 0 once the sprite is decoded so it NEVER plays cut off!
          stateObj.frameIndex = 0;
          stateObj.lastFrameTime = performance.now();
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
