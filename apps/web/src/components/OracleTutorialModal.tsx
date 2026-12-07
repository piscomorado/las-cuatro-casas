import React, { useEffect, useState } from 'react';
import { PieceType } from '@lcch/engine';
import { PieceIcon, SvgPieceIcon } from './PieceIcon';

export interface OracleTutorialModalProps {
  isOpen: boolean;
  onClose: (dontShowAgain?: boolean) => void;
  onOpenPdfManual?: () => void;
}

type TileTeam = 'red' | 'blue' | 'green' | 'amber' | 'ruin' | 'ok' | 'bad' | 'gold';
type OracleMood = 'guide' | 'warning' | 'cast' | 'action' | 'power' | 'dramatic' | 'mystic' | 'triumph';

interface BoardTile {
  q: number;
  r: number;
  team: TileTeam;
  piece?: PieceType;
  stackTop?: { team: TileTeam; piece: PieceType };
  dashed?: boolean;
  badge?: { text: string; bg: string };
  pulse?: boolean;
  markerText?: string;
}

interface BoardArrow {
  from: [number, number];
  to: [number, number];
  color: string;
  curve?: number;
  label?: string;
}

interface MatchStep {
  tag: string;
  mood: OracleMood;
  speech: string;
  doRule: string;
  dontRule: string;
  tiles: BoardTile[];
  arrows?: BoardArrow[];
}

interface WarriorRow {
  type: PieceType;
  name: string;
  qty: string;
  summary: string;
  speech: string;
  img: string;
}

const WARRIOR_ROWS: WarriorRow[] = [
  {
    type: 'SO',
    name: 'Soberano',
    qty: '×1',
    summary: 'Se desliza 1 paso libre (paso físico). Si lo rodean 6/6, muere.',
    speech:
      '«El Soberano avanza 1 paso libre respetando el paso físico. Si sus 6 lados se llenan, muere y tu Casa cae.»',
    img: '/assets/tutorial/hero_so.webp',
  },
  {
    type: 'EX',
    name: 'Explorador',
    qty: '×3',
    summary: 'Se desliza cualquier distancia por el borde libre del territorio.',
    speech:
      '«El Explorador recorre cualquier distancia por el borde libre del territorio sin despegarse. No puede trepar.»',
    img: '/assets/tutorial/hero_ex.webp',
  },
  {
    type: 'CZ',
    name: 'Cazador',
    qty: '×3',
    summary: 'Línea recta hasta 4 pasos; salta 1 ficha de altura 1 (altura 2+ lo frena).',
    speech:
      '«El Cazador salta en línea recta hasta 4 pasos sobre fichas de altura 1. Una pila de altura 2 o más lo detiene.»',
    img: '/assets/tutorial/hero_cz.webp',
  },
  {
    type: 'BS',
    name: 'Bestia',
    qty: '×2',
    summary: 'Salta en línea recta toda una fila continua al 1.er hueco libre.',
    speech:
      '«La Bestia salta sobre cualquier fila continua de fichas y cae en el primer hueco libre al otro lado, ignorando pasos estrechos.»',
    img: '/assets/tutorial/hero_bs.webp',
  },
  {
    type: 'GI',
    name: 'Gigante',
    qty: '×2',
    summary: 'Avanza 1 paso o trepa encima de pilas, inmovilizando la de abajo.',
    speech:
      '«El Gigante avanza 1 paso o escala encima de cualquier ficha o pila, inmovilizando a la pieza de abajo mientras esté arriba.»',
    img: '/assets/tutorial/hero_gi.webp',
  },
  {
    type: 'HE',
    name: 'Hechicero',
    qty: '×1',
    summary: 'En el suelo copia el movimiento de una ficha adyacente (nunca NI).',
    speech:
      '«El Hechicero copia por un turno el poder de cualquier ficha superior que toque (viva o ruina), excepto el Nigromante.»',
    img: '/assets/tutorial/hero_he.webp',
  },
  {
    type: 'NI',
    name: 'Nigromante',
    qty: '×1',
    summary: 'Desliza 1, intercambia con adyacente (paso físico) o destierra enemiga sola.',
    speech:
      '«El Nigromante desliza 1 paso, cambia su lugar con una ficha que toque (respetando el paso físico para que ambas quepan) o destierra a reserva una enemiga sola.»',
    img: '/assets/tutorial/hero_ni.webp',
  },
];

// 7 crystal-clear SÍ / NO live-board lessons (100% geometrically valid & connected!) + Step 8 Warrior Table
const MATCH_STEPS: MatchStep[] = [
  {
    tag: '1 · La Apertura (3 fichas por Casa)',
    mood: 'guide',
    doRule: '✅ SÍ: 3 fichas siempre conectadas; tu Soberano separado de otros Soberanos',
    dontRule: '❌ NO: Nunca pongas un Soberano pegado a otro Soberano (✕)',
    speech:
      '«En la Apertura, cada Casa coloca 3 fichas SIEMPRE pegadas al territorio. ✅ Tu Soberano puede entrar 1.º, 2.º o 3.º, lejos de otros Soberanos (✓). ❌ NUNCA puedes colocar un Soberano tocando a otro Soberano (✕).»',
    // 100% connected 3-House opening: Red touches Blue EX (1,0) & Green BS (0,1); all 3 SO are distance >= 2 apart!
    tiles: [
      { q: -1, r: 0, team: 'red', piece: 'EX' },
      { q: 0, r: 0, team: 'red', piece: 'SO', pulse: true },
      { q: -1, r: 1, team: 'red', piece: 'GI' },
      { q: 1, r: 0, team: 'blue', piece: 'EX' },
      { q: 2, r: 0, team: 'blue', piece: 'SO', pulse: true },
      { q: 2, r: -1, team: 'blue', piece: 'CZ' },
      { q: 0, r: 1, team: 'green', piece: 'BS' },
      { q: 0, r: 2, team: 'green', piece: 'SO', pulse: true },
      { q: -1, r: 2, team: 'green', piece: 'CZ' },
      // Illegal Sovereign spot (adjacent to Red SO at 0,0)
      { q: 1, r: -1, team: 'bad', dashed: true, markerText: '✕', badge: { text: 'NO SO', bg: '#dc2626' } },
      // Legal Sovereign spot (touches Blue CZ at 2,-1, distance >= 2 from all Sovereigns)
      { q: 2, r: -2, team: 'ok', dashed: true, markerText: '✓', badge: { text: 'SÍ SO', bg: '#16a34a' } },
    ],
  },
  {
    tag: '2 · Regla Sagrada: Un Solo Territorio',
    mood: 'warning',
    doRule: '✅ SÍ: Mueve fichas del borde (como el Explorador) sin separar el mapa',
    dontRule: '❌ NO: Nunca muevas una ficha puente (🔒) que parta el tablero en 2 islas',
    speech:
      '«¡Cuidado aquí! Todas las fichas deben formar UN SOLO TERRITORIO. ❌ La Bestia del centro (🔒) es un puente: si sale, parte el mapa en dos islas — ¡PROHIBIDO! ✅ En cambio, el Explorador en la punta SÍ puede deslizarse sin romper nada.»',
    tiles: [
      { q: -2, r: 0, team: 'red', piece: 'SO' },
      { q: -1, r: 0, team: 'red', piece: 'GI' },
      { q: 0, r: 0, team: 'green', piece: 'BS', pulse: true, badge: { text: '🔒 NO', bg: '#dc2626' } },
      { q: 1, r: 0, team: 'blue', piece: 'SO' },
      { q: 1, r: -1, team: 'blue', piece: 'CZ' },
      { q: 2, r: 0, team: 'blue', piece: 'EX', pulse: true },
      { q: 0, r: 1, team: 'bad', dashed: true, markerText: '✕' },
      { q: 2, r: -1, team: 'ok', dashed: true, markerText: '✓' },
    ],
    arrows: [
      { from: [0, 0], to: [0, 1], color: '#f87171', curve: -10 },
      { from: [2, 0], to: [2, -1], color: '#4ade80', curve: 18 },
    ],
  },
  {
    tag: '3 · Movimiento 1/3: Deslizamiento por el Borde',
    mood: 'cast',
    doRule: '✅ SÍ: Rodea libremente por el borde exterior (Explorador, Soberano)',
    dontRule: '❌ NO: No puedes colarte por un hueco apretado donde la ficha no cabe (✕)',
    speech:
      '«Primera clase de movimiento: DESLIZAMIENTO. ✅ El Explorador SÍ puede deslizarse por todo el borde libre hasta el otro extremo (✓). ❌ Pero NO puede meterse en el hueco cerrado (✕): los dos flancos bloquean el paso físico.»',
    tiles: [
      { q: -1, r: -1, team: 'red', piece: 'EX', pulse: true },
      { q: -1, r: 0, team: 'red', piece: 'GI' },
      { q: 0, r: 0, team: 'red', piece: 'SO' },
      { q: 1, r: -1, team: 'blue', piece: 'CZ' },
      { q: 2, r: -1, team: 'blue', piece: 'SO' },
      { q: 0, r: 1, team: 'green', piece: 'CZ' },
      { q: 1, r: 1, team: 'green', piece: 'BS' },
      { q: 0, r: 2, team: 'green', piece: 'SO' },
      // Narrow physical gate pocket at (1,0): flanked by (2,-1) and (1,1)!
      { q: 1, r: 0, team: 'bad', dashed: true, markerText: '✕', badge: { text: 'CERRADO', bg: '#dc2626' } },
      // Free outer edge destination
      { q: 3, r: -1, team: 'ok', dashed: true, markerText: '✓' },
    ],
    arrows: [
      { from: [-1, -1], to: [3, -1], color: '#38bdf8', curve: -54 },
      { from: [2, 0], to: [1, 0], color: '#f87171', curve: 0 },
    ],
  },
  {
    tag: '4 · Movimiento 2/3: Salto REAL en Línea Recta',
    mood: 'action',
    doRule: '✅ SÍ: La Bestia salta en línea recta sobre la fila continua al 1.er hueco vacío',
    dontRule: '❌ NO: La Bestia NO puede caminar 1 paso al vacío sin saltar ninguna ficha (✕)',
    speech:
      '«Segunda clase: SALTO EN LÍNEA RECTA. Mira a la Bestia: ✅ SÍ salta por encima de toda la fila continua de 3 fichas hasta caer en el primer hueco vacío (✓). ❌ NO puede caminar 1 paso al espacio vacío vecino (✕): siempre debe saltar fichas.»',
    // Real straight-line jump along r=0 from (-1,0) OVER (0,0), (1,0), (2,0) into the framed empty gap (3,0), with (4,0) beyond!
    tiles: [
      { q: -1, r: -1, team: 'red', piece: 'EX' },
      { q: 0, r: -1, team: 'red', piece: 'SO' },
      { q: 2, r: -1, team: 'blue', piece: 'SO' },
      { q: 3, r: -1, team: 'blue', piece: 'CZ' },
      { q: 4, r: -1, team: 'blue', piece: 'GI' },
      { q: -1, r: 0, team: 'green', piece: 'BS', pulse: true },
      { q: 0, r: 0, team: 'red', piece: 'CZ' },
      { q: 1, r: 0, team: 'blue', piece: 'EX' },
      { q: 2, r: 0, team: 'red', piece: 'GI' },
      { q: 4, r: 0, team: 'red', piece: 'CZ' },
      { q: -2, r: 1, team: 'green', piece: 'CZ' },
      { q: -1, r: 1, team: 'green', piece: 'SO' },
      // Framed empty gap in the straight line (first free space after 3 occupied hexes!)
      { q: 3, r: 0, team: 'ok', dashed: true, markerText: '✓', badge: { text: 'VACÍO ✓', bg: '#16a34a' } },
      // Framed adjacent empty space on the left (illegal 1-step walk without jumping)
      { q: -2, r: 0, team: 'bad', dashed: true, markerText: '✕' },
    ],
    arrows: [
      { from: [-1, 0], to: [3, 0], color: '#4ade80', curve: -54 },
      { from: [-1, 0], to: [-2, 0], color: '#f87171', curve: 0 },
    ],
  },
  {
    tag: '5 · Movimiento 3/3: Escalada por Encima',
    mood: 'power',
    doRule: '✅ SÍ: El Gigante sube 1 paso ENCIMA de otra ficha (altura 2) y la congela',
    dontRule: '❌ NO: La ficha atrapada debajo (Soberano) NO puede moverse ni escapar',
    speech:
      '«Tercera clase: ESCALADA. ✅ El Gigante SÍ puede trepar 1 paso encima de cualquier ficha o pila (altura 2). Mientras esté arriba, la pieza de abajo queda bloqueada: ❌ el Soberano atrapado NO puede escapar aunque tenga espacio libre.»',
    tiles: [
      { q: 0, r: 0, team: 'red', piece: 'SO' },
      { q: 1, r: -1, team: 'red', piece: 'EX' },
      { q: 1, r: 0, team: 'red', piece: 'GI', pulse: true },
      { q: 2, r: -1, team: 'blue', piece: 'EX' },
      {
        q: 2,
        r: 0,
        team: 'blue',
        piece: 'SO',
        stackTop: { team: 'red', piece: 'GI' },
        badge: { text: '🔒 2', bg: '#d97706' },
      },
      { q: 1, r: 1, team: 'green', piece: 'CZ' },
      { q: 1, r: 2, team: 'green', piece: 'SO' },
      { q: 3, r: 0, team: 'bad', dashed: true, markerText: '✕' },
    ],
    arrows: [
      { from: [1, 0], to: [2, 0], color: '#fbbf24', curve: -22 },
      { from: [2, 0], to: [3, 0], color: '#f87171', curve: 14 },
    ],
  },
  {
    tag: '6 · La Casa Caída: Muerte del Soberano (6/6)',
    mood: 'dramatic',
    doRule: '✅ SÍ: Cualquier combinación de enemigos, aliados o ruinas en los 6 lados lo mata',
    dontRule: '☠️ Al llenarse el 6.º lado, el Soberano muere al instante y su Casa cae',
    speech:
      '«¿Cómo cae una Casa? Cuando los 6 lados del Soberano quedan ocupados —da igual si son enemigos, aliados o ruinas. Mira cómo el Cazador ocupa el último hueco libre (6/6): en ese instante el Soberano muere y su Casa queda eliminada.»',
    // 5 sides around Sovereign (2,0) are occupied + 6th side (1,1) is EMPTY waiting for Cazador (0,2) to close 6/6!
    tiles: [
      { q: 0, r: 0, team: 'red', piece: 'SO' },
      { q: 1, r: 0, team: 'red', piece: 'CZ' },
      { q: 3, r: -1, team: 'red', piece: 'EX' },
      { q: 2, r: 0, team: 'blue', piece: 'SO', pulse: true, badge: { text: '☠️ 6/6', bg: '#dc2626' } },
      { q: 2, r: -1, team: 'blue', piece: 'EX' },
      { q: 3, r: 0, team: 'blue', piece: 'CZ' },
      { q: 2, r: 1, team: 'green', piece: 'BS' },
      { q: 1, r: 1, team: 'ok', dashed: true, markerText: '6/6' },
      { q: 1, r: 2, team: 'green', piece: 'SO' },
      { q: 0, r: 2, team: 'green', piece: 'CZ', pulse: true },
    ],
    arrows: [{ from: [0, 2], to: [1, 1], color: '#4ade80', curve: -14 }],
  },
  {
    tag: '7 · Las Ruinas: Cómo Jugar con Ellas',
    mood: 'mystic',
    doRule: '✅ SÍ: Las fichas vivas rodean, abandonan, saltan o escalan sobre las Ruinas',
    dontRule: '❌ NO: Las Ruinas quedan inmóviles en el tablero, pero mantienen unido el territorio',
    speech:
      '«El Soberano ha sido derrotado y ahora quedan sus Ruinas, las cuales quedan inmóviles en el tablero. ❌ Las Ruinas nunca se mueven, pero mantienen unido el territorio. ✅ Las fichas vivas SÍ pueden rodearlas, abandonarlas, saltar por encima de ellas (✓) o usarlas para encerrar 6/6 a otro Soberano.»',
    // Real straight-line jump of Bestia (2,1) OVER Ruins (2,0) and (2,-1) to (2,-2) + Explorador gliding around Ruins to (3,1)!
    tiles: [
      { q: 0, r: 0, team: 'red', piece: 'SO' },
      { q: 1, r: 0, team: 'red', piece: 'CZ' },
      { q: 3, r: -1, team: 'red', piece: 'EX', pulse: true },
      { q: 2, r: 0, team: 'ruin', piece: 'SO', badge: { text: '🔒', bg: '#52525b' } },
      { q: 2, r: -1, team: 'ruin', piece: 'EX' },
      { q: 3, r: 0, team: 'ruin', piece: 'CZ' },
      { q: 2, r: 1, team: 'green', piece: 'BS', pulse: true },
      { q: 1, r: 1, team: 'green', piece: 'CZ' },
      { q: 1, r: 2, team: 'green', piece: 'SO' },
      { q: 2, r: -2, team: 'ok', dashed: true, markerText: '✓' },
      { q: 3, r: 1, team: 'ok', dashed: true, markerText: '✓' },
    ],
    arrows: [
      { from: [2, 1], to: [2, -2], color: '#4ade80', curve: -36 },
      { from: [3, -1], to: [3, 1], color: '#38bdf8', curve: 32 },
    ],
  },
];

const MOOD_META: Record<
  OracleMood,
  { animClass: string; glow: string; border: string; runes: string[]; badge: string }
> = {
  guide: {
    animClass: 'oracle-anim-guide',
    glow: 'rgba(245, 158, 11, 0.55)',
    border: 'border-amber-400/75',
    runes: ['ᚠ', 'ᚱ', 'ᛟ'],
    badge: 'Tejiendo el Inicio',
  },
  warning: {
    animClass: 'oracle-anim-warning',
    glow: 'rgba(239, 68, 68, 0.65)',
    border: 'border-red-400/80',
    runes: ['✕', 'ᚦ', '✕'],
    badge: '¡Advertencia!',
  },
  cast: {
    animClass: 'oracle-anim-cast',
    glow: 'rgba(56, 189, 248, 0.6)',
    border: 'border-sky-400/75',
    runes: ['ᚨ', 'ᚱ', 'ᚲ'],
    badge: 'Flujo del Borde',
  },
  action: {
    animClass: 'oracle-anim-action',
    glow: 'rgba(74, 222, 128, 0.6)',
    border: 'border-emerald-400/80',
    runes: ['⚡', 'ᛏ', '⚡'],
    badge: '¡Salto Aéreo!',
  },
  power: {
    animClass: 'oracle-anim-power',
    glow: 'rgba(251, 191, 36, 0.65)',
    border: 'border-amber-400/80',
    runes: ['ᛒ', 'ᛏ', 'ᛟ'],
    badge: 'Dominio de Altura',
  },
  dramatic: {
    animClass: 'oracle-anim-dramatic',
    glow: 'rgba(220, 38, 38, 0.72)',
    border: 'border-red-500/85',
    runes: ['☠', 'ᚺ', '☠'],
    badge: 'Caída 6/6',
  },
  mystic: {
    animClass: 'oracle-anim-mystic',
    glow: 'rgba(168, 85, 247, 0.62)',
    border: 'border-purple-400/80',
    runes: ['ᛇ', 'ᛉ', 'ᛟ'],
    badge: 'Oráculo de Ruinas',
  },
  triumph: {
    animClass: 'oracle-anim-guide',
    glow: 'rgba(251, 191, 36, 0.65)',
    border: 'border-amber-400/80',
    runes: ['⚔', 'ᚠ', 'ᛟ'],
    badge: 'Los 7 Guerreros',
  },
};

const TEAM_STYLES: Record<TileTeam, { fill: string; stroke: string }> = {
  red: { fill: '#b91c1c', stroke: '#f87171' },
  blue: { fill: '#1d4ed8', stroke: '#60a5fa' },
  green: { fill: '#15803d', stroke: '#4ade80' },
  amber: { fill: '#b45309', stroke: '#fbbf24' },
  ruin: { fill: '#3f3f46', stroke: '#94a3b8' },
  ok: { fill: 'rgba(34, 197, 94, 0.24)', stroke: '#22c55e' },
  bad: { fill: 'rgba(239, 68, 68, 0.24)', stroke: '#ef4444' },
  gold: { fill: 'rgba(251, 191, 36, 0.25)', stroke: '#fbbf24' },
};

function hexToPt(q: number, r: number, size: number) {
  return {
    x: size * Math.sqrt(3) * (q + r / 2),
    y: size * 1.5 * r,
  };
}

function hexPoly(cx: number, cy: number, size: number) {
  const pts: string[] = [];
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 180) * (60 * i - 30);
    pts.push(`${(cx + size * Math.cos(a)).toFixed(1)},${(cy + size * Math.sin(a)).toFixed(1)}`);
  }
  return pts.join(' ');
}

export const OracleTutorialModal: React.FC<OracleTutorialModalProps> = ({
  isOpen,
  onClose,
  onOpenPdfManual,
}) => {
  const TOTAL_STEPS = MATCH_STEPS.length + 1; // 7 live SÍ/NO steps + Step 8 Warrior Table
  const [step, setStep] = useState(0);
  const [selectedWarriorIdx, setSelectedWarriorIdx] = useState(0);
  const [dontShowAgain, setDontShowAgain] = useState(true);
  const [autoPlay, setAutoPlay] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setStep(0);
    setAutoPlay(false);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || !autoPlay) return;
    if (step >= TOTAL_STEPS - 1) {
      setAutoPlay(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setStep((s) => Math.min(TOTAL_STEPS - 1, s + 1));
    }, 6000);
    return () => window.clearTimeout(timer);
  }, [isOpen, autoPlay, step, TOTAL_STEPS]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose(dontShowAgain);
      if (e.key === 'ArrowRight') {
        setAutoPlay(false);
        setStep((s) => Math.min(TOTAL_STEPS - 1, s + 1));
      }
      if (e.key === 'ArrowLeft') {
        setAutoPlay(false);
        setStep((s) => Math.max(0, s - 1));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, dontShowAgain, onClose, TOTAL_STEPS]);

  if (!isOpen) return null;

  const isWarriorTableStep = step === TOTAL_STEPS - 1;
  const currentMatch = !isWarriorTableStep ? MATCH_STEPS[step] : null;
  const currentWarrior = WARRIOR_ROWS[selectedWarriorIdx];
  const currentMood: OracleMood = currentMatch ? currentMatch.mood : 'triumph';
  const moodStyle = MOOD_META[currentMood];

  const activeSpeech = currentMatch ? currentMatch.speech : currentWarrior.speech;
  const activeHeading = currentMatch
    ? currentMatch.tag
    : `Tabla de Movimientos · ${currentWarrior.name} (${currentWarrior.type})`;

  // Full-screen SVG live board emulation
  const renderLiveFullBoard = () => {
    if (!currentMatch) return null;
    const size = 40;
    const pts = currentMatch.tiles.map((t) => hexToPt(t.q, t.r, size));
    const xs = pts.map((p) => p.x);
    const ys = pts.map((p) => p.y);
    const padX = size * 1.45;
    const padY = size * 1.45;
    const minX = Math.min(...xs) - padX;
    const maxX = Math.max(...xs) + padX;
    const minY = Math.min(...ys) - padY;
    const maxY = Math.max(...ys) + padY;
    const w = maxX - minX;
    const h = maxY - minY;

    return (
      <div className="relative w-full h-full flex flex-col items-center justify-center pt-12 pb-[235px] sm:pb-[265px] px-2 sm:px-6">
        {/* Clear ✅ SÍ / ❌ NO Rule Strip */}
        <div className="mb-2 flex flex-col items-center gap-1 max-w-xl w-full animate-fade-in">
          <div className="w-full sm:w-auto px-3 py-1 rounded-full bg-emerald-950/85 border border-emerald-400/50 text-emerald-200 text-[10.5px] sm:text-xs font-bold text-center shadow-lg">
            {currentMatch.doRule}
          </div>
          <div className="w-full sm:w-auto px-3 py-1 rounded-full bg-red-950/85 border border-red-400/50 text-red-200 text-[10.5px] sm:text-xs font-bold text-center shadow-lg">
            {currentMatch.dontRule}
          </div>
        </div>

        {/* Full-bleed live hexagonal board */}
        <svg
          key={`board-step-${step}`}
          viewBox={`${minX.toFixed(1)} ${minY.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)}`}
          className="w-full max-w-2xl h-full max-h-[48vh] sm:max-h-[54vh] drop-shadow-[0_14px_34px_rgba(0,0,0,0.88)]"
          role="img"
          aria-label={currentMatch.tag}
        >
          <defs>
            <style>{`
              @keyframes sgDashFlow {
                from { stroke-dashoffset: 24; }
                to { stroke-dashoffset: 0; }
              }
              .sg-live-arrow {
                animation: sgDashFlow 0.85s linear infinite;
              }
              @keyframes sgHexPop {
                0% { opacity: 0.35; transform: scale(0.95); }
                100% { opacity: 1; transform: scale(1); }
              }
              .sg-hex-enter {
                transform-box: fill-box;
                transform-origin: center;
                animation: sgHexPop 0.35s ease-out both;
              }
            `}</style>
          </defs>

          {/* 1. Hex tiles */}
          {currentMatch.tiles.map((t, idx) => {
            const p = pts[idx];
            const st = TEAM_STYLES[t.team];
            const hasStack = Boolean(t.stackTop);
            const topSt = t.stackTop ? TEAM_STYLES[t.stackTop.team] : null;
            return (
              <g key={`${t.q},${t.r},${idx}`} className="sg-hex-enter">
                {t.pulse && (
                  <polygon
                    points={hexPoly(p.x, p.y, size * 1.07)}
                    fill="none"
                    stroke={t.team === 'bad' ? '#ef4444' : '#fbbf24'}
                    strokeWidth="2.8"
                    strokeDasharray="6 4"
                    opacity="0.92"
                  />
                )}
                <polygon
                  points={hexPoly(p.x, p.y, size * 0.94)}
                  fill={st.fill}
                  stroke={st.stroke}
                  strokeWidth={t.dashed ? '2.6' : '2.4'}
                  strokeDasharray={t.dashed ? '6 4' : undefined}
                />

                {t.piece && !hasStack && (
                  <g opacity={t.team === 'ruin' ? 0.78 : 1}>
                    <SvgPieceIcon type={t.piece} x={p.x - 19} y={p.y - 19} size={38} white />
                  </g>
                )}

                {t.markerText && !t.piece && (
                  <text
                    x={p.x}
                    y={p.y + (t.markerText.length > 1 ? 5 : 7)}
                    textAnchor="middle"
                    fill={st.stroke}
                    fontSize={t.markerText.length > 1 ? '14' : '21'}
                    fontWeight="900"
                    fontFamily="system-ui, sans-serif"
                  >
                    {t.markerText}
                  </text>
                )}

                {/* Elevated stacked piece (Gigante climbing on top) */}
                {t.stackTop && topSt && (
                  <g transform="translate(0, -10)">
                    <polygon
                      points={hexPoly(p.x, p.y, size * 0.85)}
                      fill={topSt.fill}
                      stroke="#fbbf24"
                      strokeWidth="3"
                    />
                    <SvgPieceIcon type={t.stackTop.piece} x={p.x - 17} y={p.y - 17} size={34} white />
                  </g>
                )}

                {t.badge && (
                  <g transform={`translate(${p.x}, ${p.y - size * 0.78})`}>
                    <rect
                      x={t.badge.text.length > 4 ? -28 : -19}
                      y="-10"
                      width={t.badge.text.length > 4 ? 56 : 38}
                      height="18"
                      rx="9"
                      fill={t.badge.bg}
                      stroke="#0f172a"
                      strokeWidth="1.6"
                    />
                    <text
                      x="0"
                      y="3"
                      textAnchor="middle"
                      fill="#ffffff"
                      fontSize="9.5"
                      fontWeight="900"
                      fontFamily="system-ui, sans-serif"
                    >
                      {t.badge.text}
                    </text>
                  </g>
                )}
              </g>
            );
          })}

          {/* 2. Animated dashed trajectories with crisp rotated arrowheads */}
          {(currentMatch.arrows ?? []).map((arr, idx) => {
            const p1 = hexToPt(arr.from[0], arr.from[1], size);
            const p2 = hexToPt(arr.to[0], arr.to[1], size);
            const dx = p2.x - p1.x;
            const dy = p2.y - p1.y;
            const dist = Math.hypot(dx, dy) || 1;
            const nx = -dy / dist;
            const ny = dx / dist;
            const curve = arr.curve ?? 0;
            const mx = (p1.x + p2.x) / 2 + nx * curve;
            const my = (p1.y + p2.y) / 2 + ny * curve;

            const tx = p2.x - mx;
            const ty = p2.y - my;
            const tLen = Math.hypot(tx, ty) || 1;
            const ux = tx / tLen;
            const uy = ty / tLen;
            const endX = p2.x - ux * 11;
            const endY = p2.y - uy * 11;
            const angleDeg = (Math.atan2(uy, ux) * 180) / Math.PI;
            const pathD = `M ${p1.x.toFixed(1)} ${p1.y.toFixed(1)} Q ${mx.toFixed(1)} ${my.toFixed(
              1,
            )} ${endX.toFixed(1)} ${endY.toFixed(1)}`;

            return (
              <g key={`arr-${idx}`}>
                <path
                  d={pathD}
                  fill="none"
                  stroke="#020617"
                  strokeWidth="8"
                  strokeLinecap="round"
                  opacity="0.88"
                />
                <path
                  d={pathD}
                  fill="none"
                  stroke={arr.color}
                  strokeWidth="4.2"
                  strokeDasharray="8 6"
                  strokeLinecap="round"
                  className="sg-live-arrow"
                />
                <circle cx={p1.x} cy={p1.y} r="5" fill={arr.color} stroke="#020617" strokeWidth="2" />
                <g transform={`translate(${endX.toFixed(1)}, ${endY.toFixed(1)}) rotate(${angleDeg.toFixed(1)})`}>
                  <polygon
                    points="11,0 -7,-7 -3.5,0 -7,7"
                    fill={arr.color}
                    stroke="#020617"
                    strokeWidth="2"
                    strokeLinejoin="round"
                  />
                </g>
              </g>
            );
          })}
        </svg>
      </div>
    );
  };

  // Final Step (Step 8): Interactive 7-Warrior Movement Reference Table
  const renderWarriorReferenceTable = () => (
    <div className="relative w-full h-full flex flex-col items-center justify-start px-3 sm:px-6 pt-14 pb-[240px] sm:pb-[265px] overflow-y-auto">
      <div className="w-full max-w-3xl">
        <div className="flex items-center justify-between gap-2 mb-2">
          <div>
            <h2 className="text-sm sm:text-lg font-black uppercase tracking-wider text-amber-300">
              Tabla de Movimientos · Los 7 Guerreros
            </h2>
            <p className="text-[11px] text-slate-400">
              Toca cualquier guerrero para ver su retrato y escuchar al Oráculo.
            </p>
          </div>
          {onOpenPdfManual && (
            <button
              type="button"
              onClick={() => {
                onClose(dontShowAgain);
                onOpenPdfManual();
              }}
              className="shrink-0 px-3 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 text-amber-200 text-[11px] font-bold cursor-pointer"
            >
              📖 PDF
            </button>
          )}
        </div>

        {/* Mobile compact portrait banner so hero art is visible on 390px too */}
        <div className="flex md:hidden items-center gap-2.5 mb-2 p-2 rounded-xl bg-slate-950/90 border border-amber-500/45">
          <img
            src={currentWarrior.img}
            alt={currentWarrior.name}
            className="w-12 h-12 rounded-lg object-cover object-top border border-amber-400/60 shrink-0"
          />
          <div className="min-w-0">
            <div className="text-xs font-black uppercase text-amber-300">
              {currentWarrior.name} ({currentWarrior.type}) · {currentWarrior.qty}
            </div>
            <div className="text-[11px] text-slate-200 leading-snug">{currentWarrior.summary}</div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-[1fr_185px] gap-3 items-start">
          <div className="rounded-2xl bg-slate-950/90 border border-amber-500/40 overflow-hidden shadow-2xl">
            {WARRIOR_ROWS.map((w, idx) => {
              const active = idx === selectedWarriorIdx;
              return (
                <button
                  key={w.type}
                  type="button"
                  onClick={() => setSelectedWarriorIdx(idx)}
                  className={`w-full text-left px-3 py-2 flex items-center gap-2.5 border-b border-slate-800/80 last:border-b-0 transition-colors cursor-pointer ${
                    active ? 'bg-amber-500/20' : 'hover:bg-slate-900/80'
                  }`}
                >
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border ${
                      active ? 'bg-amber-500/30 border-amber-400' : 'bg-slate-900 border-slate-700'
                    }`}
                  >
                    <PieceIcon type={w.type} size={20} white />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className={`text-xs font-black uppercase ${active ? 'text-amber-200' : 'text-white'}`}>
                        {w.name} ({w.type})
                      </span>
                      <span className="text-[10px] font-bold text-amber-400">{w.qty}</span>
                    </div>
                    <p className="text-[10.5px] sm:text-[11px] text-slate-300 leading-snug">{w.summary}</p>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="hidden md:flex flex-col items-center rounded-2xl bg-slate-950/90 border border-amber-500/45 p-2.5 shadow-2xl">
            <div className="w-full h-56 rounded-xl overflow-hidden border border-amber-500/50 bg-black">
              <img
                src={currentWarrior.img}
                alt={currentWarrior.name}
                className="w-full h-full object-cover object-top"
              />
            </div>
            <div className="mt-2 text-xs font-black uppercase text-amber-300">
              {currentWarrior.name} ({currentWarrior.qty})
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div
      className="fixed inset-0 z-[70] overflow-hidden select-none animate-fade-in"
      style={{
        background:
          'radial-gradient(circle at 50% 34%, rgba(30, 41, 75, 0.52) 0%, rgba(5, 8, 18, 0.96) 62%, #02040a 100%)',
      }}
    >
      {/* Contextual Oracle Animations */}
      <style>{`
        @keyframes oracleGuideFloat {
          0%, 100% { transform: scaleX(-1) translateY(0px) rotate(0deg); }
          50% { transform: scaleX(-1) translateY(-7px) rotate(-1.5deg); }
        }
        @keyframes oracleWarningShake {
          0% { transform: scaleX(-1) translateX(0px) scale(1); }
          15% { transform: scaleX(-1) translateX(-5px) rotate(-3deg) scale(1.04); }
          30% { transform: scaleX(-1) translateX(5px) rotate(3deg) scale(1.04); }
          45% { transform: scaleX(-1) translateX(-3px) rotate(-2deg) scale(1.02); }
          60%, 100% { transform: scaleX(-1) translateY(-5px) rotate(0deg) scale(1); }
        }
        @keyframes oracleCastSweep {
          0%, 100% { transform: scaleX(-1) translate(0px, 0px) rotate(0deg); }
          40% { transform: scaleX(-1) translate(-6px, -8px) rotate(-3deg) scale(1.04); }
          70% { transform: scaleX(-1) translate(-2px, -3px) rotate(-1deg) scale(1.02); }
        }
        @keyframes oracleActionLunge {
          0% { transform: scaleX(-1) translate(0px, 0px) scale(1); }
          30% { transform: scaleX(-1) translate(-10px, -10px) rotate(-4deg) scale(1.07); }
          65% { transform: scaleX(-1) translate(-3px, -4px) rotate(-1deg) scale(1.02); }
          100% { transform: scaleX(-1) translate(0px, 0px) scale(1); }
        }
        @keyframes oraclePowerRise {
          0%, 100% { transform: scaleX(-1) translateY(0px) scale(1); }
          50% { transform: scaleX(-1) translateY(-11px) scale(1.06); }
        }
        @keyframes oracleDramaticPulse {
          0%, 100% { transform: scaleX(-1) translateY(0px) scale(1.02); }
          25% { transform: scaleX(-1) translate(-4px, -6px) scale(1.08); }
          55% { transform: scaleX(-1) translateY(-3px) scale(1.04); }
        }
        @keyframes oracleMysticHover {
          0%, 100% { transform: scaleX(-1) translateY(0px) rotate(1deg); }
          50% { transform: scaleX(-1) translateY(-10px) rotate(-2deg) scale(1.03); }
        }
        @keyframes runeOrbit {
          0%, 100% { transform: translateY(0px) scale(0.95); opacity: 0.55; }
          50% { transform: translateY(-12px) scale(1.18); opacity: 1; }
        }
        .oracle-anim-guide { animation: oracleGuideFloat 3.4s ease-in-out infinite; }
        .oracle-anim-warning { animation: oracleWarningShake 2.1s ease-in-out infinite; }
        .oracle-anim-cast { animation: oracleCastSweep 2.6s ease-in-out infinite; }
        .oracle-anim-action { animation: oracleActionLunge 2.2s ease-in-out infinite; }
        .oracle-anim-power { animation: oraclePowerRise 2.8s ease-in-out infinite; }
        .oracle-anim-dramatic { animation: oracleDramaticPulse 2.0s ease-in-out infinite; }
        .oracle-anim-mystic { animation: oracleMysticHover 3.8s ease-in-out infinite; }
        .oracle-rune-float { animation: runeOrbit 2.4s ease-in-out infinite; }
      `}</style>

      {/* MINIMAL FLOATING TOP BAR */}
      <div className="fixed top-0 inset-x-0 z-30 px-3 sm:px-5 py-2.5 flex items-center justify-between gap-2 bg-gradient-to-b from-black/85 via-black/45 to-transparent">
        <div className="flex items-center gap-2">
          <span className="text-[11px] sm:text-xs font-black uppercase tracking-widest text-amber-300">
            ✨ {step + 1} / {TOTAL_STEPS}
          </span>
          <div className="flex items-center gap-1">
            {Array.from({ length: TOTAL_STEPS }).map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  setAutoPlay(false);
                  setStep(idx);
                }}
                aria-label={`Ir al paso ${idx + 1}`}
                className={`h-2 rounded-full transition-all cursor-pointer ${
                  idx === step
                    ? 'w-5 bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.9)]'
                    : idx < step
                    ? 'w-2 bg-amber-600/80 hover:bg-amber-400'
                    : 'w-2 bg-slate-600/70 hover:bg-slate-400'
                }`}
              />
            ))}
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {!isWarriorTableStep && (
            <button
              type="button"
              onClick={() => setAutoPlay((p) => !p)}
              className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold transition-colors cursor-pointer ${
                autoPlay
                  ? 'bg-amber-500/25 border-amber-400 text-amber-200'
                  : 'bg-slate-900/85 border-slate-700 text-slate-300 hover:text-white'
              }`}
            >
              {autoPlay ? '⏸ Pausa' : '▶ Auto'}
            </button>
          )}
          <button
            type="button"
            onClick={() => onClose(dontShowAgain)}
            className="px-2.5 py-1 rounded-lg bg-slate-900/85 hover:bg-slate-800 border border-slate-700 text-slate-200 text-[11px] font-bold transition-colors cursor-pointer"
          >
            Saltar ✕
          </button>
        </div>
      </div>

      {/* FULL-SCREEN LIVE BOARD OR WARRIOR TABLE */}
      {isWarriorTableStep ? renderWarriorReferenceTable() : renderLiveFullBoard()}

      {/* PROMINENT ANIMATED ORACLE COMMENTATOR + SPEECH BUBBLE */}
      <div className="fixed bottom-0 inset-x-0 z-30 pointer-events-none bg-gradient-to-t from-black via-black/90 to-transparent pt-8 pb-3 px-2 sm:px-6">
        <div className="max-w-4xl mx-auto flex items-end gap-1.5 sm:gap-4">
          {/* LARGE, PROMINENT, ANIMATED ORACLE FACING RIGHT */}
          <div
            key={`oracle-mood-${step}`}
            className="relative shrink-0 w-32 h-44 sm:w-48 sm:h-64 -mb-3 -ml-1 sm:ml-0 pointer-events-none flex items-end justify-center"
          >
            {/* Dynamic magical aura behind Oracle */}
            <div
              className="absolute inset-x-2 bottom-4 top-6 rounded-full blur-2xl opacity-75 transition-all duration-500"
              style={{
                background: `radial-gradient(circle, ${moodStyle.glow} 0%, transparent 72%)`,
              }}
              aria-hidden="true"
            />

            {/* Floating contextual runes around her hands */}
            <span
              className="oracle-rune-float absolute right-1 top-6 text-amber-300 text-sm sm:text-base font-black drop-shadow-[0_0_8px_rgba(251,191,36,0.9)]"
              style={{ animationDelay: '0s' }}
              aria-hidden="true"
            >
              {moodStyle.runes[0]}
            </span>
            <span
              className="oracle-rune-float absolute right-5 top-16 text-amber-200 text-xs sm:text-sm font-black drop-shadow-[0_0_8px_rgba(251,191,36,0.9)]"
              style={{ animationDelay: '0.6s' }}
              aria-hidden="true"
            >
              {moodStyle.runes[1]}
            </span>
            <span
              className="oracle-rune-float absolute left-2 top-10 text-amber-300/90 text-xs sm:text-sm font-black drop-shadow-[0_0_8px_rgba(251,191,36,0.9)]"
              style={{ animationDelay: '1.2s' }}
              aria-hidden="true"
            >
              {moodStyle.runes[2]}
            </span>

            {/* Oracle Character Sprite (mirrored via keyframe scaleX(-1) to face RIGHT + contextual motion) */}
            <img
              src="/assets/tutorial/oracle_weaver.webp"
              alt="El Oráculo de las Ruinas"
              className={`relative z-10 w-full h-full object-contain object-bottom ${moodStyle.animClass}`}
              style={{
                filter: `drop-shadow(0 0 18px ${moodStyle.glow})`,
                WebkitMaskImage:
                  'radial-gradient(ellipse 76% 84% at 50% 48%, black 56%, transparent 98%)',
                maskImage:
                  'radial-gradient(ellipse 76% 84% at 50% 48%, black 56%, transparent 98%)',
              }}
            />

            {/* Action Mood Tag beneath Oracle */}
            <div className="absolute bottom-1 left-1/2 -translate-x-1/2 z-20 whitespace-nowrap px-2 py-0.5 rounded-full bg-slate-950/90 border border-amber-400/60 text-[9px] sm:text-[10px] font-black uppercase tracking-wider text-amber-200 shadow-lg">
              {moodStyle.badge}
            </div>
          </div>

          {/* POINTED COMIC SPEECH BUBBLE + CONTROLS */}
          <div className="pointer-events-auto flex-1 min-w-0 flex flex-col gap-2">
            <div
              key={`bubble-${step}-${selectedWarriorIdx}`}
              className={`relative rounded-2xl bg-slate-950/94 backdrop-blur-md border-2 ${moodStyle.border} px-3 py-2.5 sm:px-4 sm:py-3 shadow-[0_10px_35px_rgba(0,0,0,0.88)] animate-fade-in`}
            >
              {/* Speech bubble tail pointing left to the Oracle */}
              <div
                className="absolute -left-2.5 bottom-10 w-0 h-0 border-y-[8px] border-y-transparent border-r-[10px] border-r-amber-400/80"
                aria-hidden="true"
              />
              <div
                className="absolute -left-[7px] bottom-10 w-0 h-0 border-y-[6px] border-y-transparent border-r-[8px] border-r-slate-950"
                aria-hidden="true"
              />

              <div className="text-[10px] sm:text-xs font-black uppercase tracking-wider text-amber-300 mb-0.5">
                {activeHeading}
              </div>
              <p className="text-[11.5px] sm:text-[13.5px] leading-snug sm:leading-relaxed text-slate-100 font-medium">
                {activeSpeech}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 px-0.5">
              <label className="flex items-center gap-1.5 text-[10.5px] sm:text-[11px] text-slate-400 hover:text-slate-200 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={dontShowAgain}
                  onChange={(e) => setDontShowAgain(e.target.checked)}
                  className="rounded border-slate-600 bg-slate-900 accent-amber-500 cursor-pointer"
                />
                <span>No mostrar al iniciar</span>
              </label>

              <div className="flex items-center gap-1.5 sm:gap-2 ml-auto">
                {step > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setAutoPlay(false);
                      setStep((s) => Math.max(0, s - 1));
                    }}
                    className="px-3 py-1.5 sm:py-2 rounded-xl bg-slate-900/95 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-bold transition-colors cursor-pointer"
                  >
                    ← Anterior
                  </button>
                )}

                {!isWarriorTableStep ? (
                  <button
                    type="button"
                    onClick={() => {
                      setAutoPlay(false);
                      setStep((s) => Math.min(TOTAL_STEPS - 1, s + 1));
                    }}
                    className="px-4 py-1.5 sm:py-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 text-xs font-black uppercase tracking-wider shadow-lg transition-all cursor-pointer"
                  >
                    Siguiente →
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setAutoPlay(false);
                      setStep(0);
                      onClose(dontShowAgain);
                    }}
                    className="px-4 py-1.5 sm:py-2 rounded-xl bg-gradient-to-r from-amber-500 via-amber-400 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 text-xs font-black uppercase tracking-wider shadow-[0_0_24px_rgba(245,158,11,0.6)] transition-all cursor-pointer"
                  >
                    ⚔️ ¡A la Batalla!
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
