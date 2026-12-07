import React, { useEffect, useState } from 'react';
import { PieceType } from '@lcch/engine';
import { PieceIcon, SvgPieceIcon } from './PieceIcon';

export interface OracleTutorialModalProps {
  isOpen: boolean;
  onClose: (dontShowAgain?: boolean) => void;
  onOpenPdfManual?: () => void;
}

type TileTeam = 'red' | 'blue' | 'green' | 'amber' | 'ruin' | 'ok' | 'bad' | 'gold';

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
}

interface MatchStep {
  tag: string;
  speech: string;
  tiles: BoardTile[];
  arrows?: BoardArrow[];
  highlightText?: string;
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
    speech: '«El Soberano avanza 1 paso libre respetando el paso físico. Si sus 6 lados se llenan, muere y tu Casa cae.»',
    img: '/assets/tutorial/hero_so.webp',
  },
  {
    type: 'EX',
    name: 'Explorador',
    qty: '×3',
    summary: 'Se desliza cualquier distancia por el borde libre del territorio.',
    speech: '«El Explorador recorre cualquier distancia por el borde libre del territorio sin despegarse. No puede trepar.»',
    img: '/assets/tutorial/hero_ex.webp',
  },
  {
    type: 'CZ',
    name: 'Cazador',
    qty: '×3',
    summary: 'Línea recta hasta 4 pasos; salta 1 ficha de altura 1 (altura 2+ lo frena).',
    speech: '«El Cazador salta en línea recta hasta 4 pasos sobre fichas de altura 1. Una pila de altura 2 o más lo detiene.»',
    img: '/assets/tutorial/hero_cz.webp',
  },
  {
    type: 'BS',
    name: 'Bestia',
    qty: '×2',
    summary: 'Salta en línea recta toda una fila continua al 1.er hueco libre.',
    speech: '«La Bestia salta sobre cualquier fila continua de fichas y cae en el primer hueco libre al otro lado, ignorando pasos estrechos.»',
    img: '/assets/tutorial/hero_bs.webp',
  },
  {
    type: 'GI',
    name: 'Gigante',
    qty: '×2',
    summary: 'Avanza 1 paso o trepa encima de pilas, inmovilizando la de abajo.',
    speech: '«El Gigante avanza 1 paso o escala encima de cualquier ficha o pila, inmovilizando a la pieza de abajo mientras esté arriba.»',
    img: '/assets/tutorial/hero_gi.webp',
  },
  {
    type: 'HE',
    name: 'Hechicero',
    qty: '×1',
    summary: 'En el suelo copia el movimiento de una ficha adyacente (nunca NI).',
    speech: '«El Hechicero copia por un turno el poder de cualquier ficha superior que toque (viva o ruina), excepto el Nigromante.»',
    img: '/assets/tutorial/hero_he.webp',
  },
  {
    type: 'NI',
    name: 'Nigromante',
    qty: '×1',
    summary: 'Desliza 1, intercambia con adyacente (paso físico) o destierra enemiga sola.',
    speech: '«El Nigromante desliza 1 paso, cambia su lugar con una ficha que toque (respetando el paso físico para que ambas quepan) o destierra a reserva una enemiga sola.»',
    img: '/assets/tutorial/hero_ni.webp',
  },
];

// 9 continuous live-match steps simulating an actual 3-House game unfolding on the full-screen board!
const MATCH_STEPS: MatchStep[] = [
  {
    tag: 'Paso 1 · Nace el Territorio',
    speech:
      '«¡Bienvenidos a la arena de Savage Gods! Aquí no existe tablero fijo: el mapa nace con la primera ficha. Observa cómo Casa Roja inicia la batalla en el centro.»',
    highlightText: 'Turno 1 · Casa Roja despliega en el centro',
    tiles: [
      { q: 0, r: 0, team: 'red', piece: 'SO', pulse: true },
      { q: 1, r: 0, team: 'ok', dashed: true, markerText: '+' },
      { q: -1, r: 0, team: 'ok', dashed: true, markerText: '+' },
      { q: 0, r: 1, team: 'ok', dashed: true, markerText: '+' },
    ],
  },
  {
    tag: 'Paso 2 · Apertura (3 Fichas)',
    speech:
      '«Antes de mover, cada Casa coloca 3 fichas de Apertura. Puedes empezar con cualquier pieza, pero tu Soberano (SO) debe entrar dentro de estas 3 —y NUNCA pegado a otro Soberano.»',
    highlightText: '✕ Casillas bloqueadas para Soberanos rivales · 3 fichas por Casa',
    tiles: [
      { q: 0, r: 0, team: 'red', piece: 'SO' },
      { q: -1, r: 0, team: 'red', piece: 'EX' },
      { q: -1, r: 1, team: 'red', piece: 'GI' },
      { q: 1, r: 0, team: 'bad', dashed: true, markerText: '✕' },
      { q: 0, r: 1, team: 'bad', dashed: true, markerText: '✕' },
      { q: 2, r: 0, team: 'blue', piece: 'SO', pulse: true },
      { q: 2, r: -1, team: 'blue', piece: 'EX' },
      { q: 3, r: 0, team: 'blue', piece: 'CZ' },
      { q: 1, r: 1, team: 'green', piece: 'BS' },
      { q: 1, r: 2, team: 'green', piece: 'SO' },
      { q: 0, r: 2, team: 'green', piece: 'CZ' },
    ],
  },
  {
    tag: 'Paso 3 · Ley Inmutable: Un Solo Territorio',
    speech:
      '«¡Atención a la regla sagrada! Todas las fichas forman UN SOLO TERRITORIO conectado. Mira la Bestia Verde en el centro: es un puente. Si intenta salir, partiría el mapa en dos islas — ¡prohibido!»',
    highlightText: '❌ Ningún movimiento puede despegar el territorio en dos grupos',
    tiles: [
      { q: 0, r: 0, team: 'red', piece: 'SO' },
      { q: -1, r: 0, team: 'red', piece: 'EX' },
      { q: -1, r: 1, team: 'red', piece: 'GI' },
      { q: 2, r: 0, team: 'blue', piece: 'SO' },
      { q: 2, r: -1, team: 'blue', piece: 'EX' },
      { q: 3, r: 0, team: 'blue', piece: 'CZ' },
      { q: 1, r: 1, team: 'green', piece: 'BS', pulse: true, badge: { text: '🔒', bg: '#dc2626' } },
      { q: 1, r: 2, team: 'green', piece: 'SO' },
      { q: 0, r: 2, team: 'green', piece: 'CZ' },
      { q: 0, r: 1, team: 'bad', dashed: true, markerText: '✕' },
    ],
    arrows: [{ from: [1, 1], to: [0, 1], color: '#f87171', curve: -14 }],
  },
  {
    tag: 'Paso 4 · Movimiento por el Borde',
    speech:
      '«Ahora empieza la acción. En tu turno colocas una ficha nueva (tocando solo tu color) o mueves una en tablero. ¡Mira al Explorador Rojo rodear todo el borde libre del territorio hasta acorralar a Casa Azul!»',
    highlightText: 'Alrededor del borde · Las piezas deslizantes respetan el paso físico',
    tiles: [
      { q: 0, r: 0, team: 'red', piece: 'SO' },
      { q: -1, r: 0, team: 'red', piece: 'EX', pulse: true },
      { q: -1, r: 1, team: 'red', piece: 'GI' },
      { q: 1, r: 0, team: 'red', piece: 'CZ' },
      { q: 2, r: 0, team: 'blue', piece: 'SO' },
      { q: 2, r: -1, team: 'blue', piece: 'EX' },
      { q: 3, r: 0, team: 'blue', piece: 'CZ' },
      { q: 1, r: 1, team: 'green', piece: 'BS' },
      { q: 1, r: 2, team: 'green', piece: 'SO' },
      { q: 0, r: 2, team: 'green', piece: 'CZ' },
      { q: 3, r: -1, team: 'ok', dashed: true },
    ],
    arrows: [{ from: [-1, 0], to: [3, -1], color: '#38bdf8', curve: -46 }],
  },
  {
    tag: 'Paso 5 · Salto en Línea Recta',
    speech:
      '«El Explorador llegó a su posición. Ahora responde Casa Verde: ¡mira cómo su Bestia carga y salta en línea recta por encima de las fichas hasta caer pegada al Soberano Azul!»',
    highlightText: 'Salto aéreo · Bestias y Cazadores atraviesan líneas por encima',
    tiles: [
      { q: 0, r: 0, team: 'red', piece: 'SO' },
      { q: -1, r: 1, team: 'red', piece: 'GI' },
      { q: 1, r: 0, team: 'red', piece: 'CZ' },
      { q: 3, r: -1, team: 'red', piece: 'EX' },
      { q: 2, r: 0, team: 'blue', piece: 'SO' },
      { q: 2, r: -1, team: 'blue', piece: 'EX' },
      { q: 3, r: 0, team: 'blue', piece: 'CZ' },
      { q: 1, r: 1, team: 'green', piece: 'BS', pulse: true },
      { q: 1, r: 2, team: 'green', piece: 'SO' },
      { q: 0, r: 2, team: 'green', piece: 'CZ' },
      { q: 2, r: 1, team: 'ok', dashed: true },
    ],
    arrows: [{ from: [1, 1], to: [2, 1], color: '#f87171', curve: 22 }],
  },
  {
    tag: 'Paso 6 · Escalada por Encima',
    speech:
      '«¡Jugada clave de Casa Roja! Su Gigante trepa directamente ENCIMA del Soberano Azul. Cuando un Gigante está arriba, la ficha inferior queda inmovilizada: el Soberano Azul ya no puede escapar.»',
    highlightText: 'Escalada · Altura 2 inmoviliza por completo a la pieza de abajo',
    tiles: [
      { q: 0, r: 0, team: 'red', piece: 'SO' },
      { q: 1, r: 0, team: 'red', piece: 'CZ' },
      { q: 1, r: -1, team: 'red', piece: 'GI', pulse: true },
      { q: 3, r: -1, team: 'red', piece: 'EX' },
      { q: 2, r: 0, team: 'blue', piece: 'SO', stackTop: { team: 'red', piece: 'GI' }, badge: { text: '2', bg: '#d97706' } },
      { q: 2, r: -1, team: 'blue', piece: 'EX' },
      { q: 3, r: 0, team: 'blue', piece: 'CZ' },
      { q: 2, r: 1, team: 'green', piece: 'BS' },
      { q: 1, r: 2, team: 'green', piece: 'SO' },
      { q: 0, r: 2, team: 'green', piece: 'CZ' },
    ],
    arrows: [{ from: [1, -1], to: [2, 0], color: '#fbbf24', curve: -18 }],
  },
  {
    tag: 'Paso 7 · ¡Muere el Soberano (6/6)!',
    speech:
      '«¡Atención! Solo quedaba 1 casilla libre alrededor del Soberano Azul. El Cazador Verde salta para cerrarla y ocupa los 6 lados: cuando un Soberano queda rodeado 6/6 —por enemigos, aliados o ruinas—, muere y su Casa cae.»',
    highlightText: '☠️ 6 de 6 lados ocupados = El Soberano muere y su Casa es eliminada',
    tiles: [
      { q: 0, r: 0, team: 'red', piece: 'SO' },
      { q: 1, r: 0, team: 'red', piece: 'CZ' },
      { q: 3, r: -1, team: 'red', piece: 'EX' },
      { q: 2, r: 0, team: 'blue', piece: 'SO', stackTop: { team: 'red', piece: 'GI' }, pulse: true, badge: { text: '☠️', bg: '#dc2626' } },
      { q: 2, r: -1, team: 'blue', piece: 'EX' },
      { q: 3, r: 0, team: 'blue', piece: 'CZ' },
      { q: 2, r: 1, team: 'green', piece: 'BS' },
      { q: 1, r: 1, team: 'green', piece: 'CZ', pulse: true },
      { q: 1, r: 2, team: 'green', piece: 'SO' },
      { q: 0, r: 2, team: 'green', piece: 'HE' },
    ],
    arrows: [{ from: [0, 2], to: [1, 1], color: '#4ade80', curve: -18 }],
  },
  {
    tag: 'Paso 8 · La Casa Caída se vuelve RUINAS',
    speech:
      '«Mira lo que pasa ahora con Casa Azul: sus fichas NO desaparecen del tablero. Todas las fichas de una Casa eliminada se petrifican al instante en RUINAS grises fijas, mientras Casa Roja y Casa Verde siguen peleando por la corona.»',
    highlightText: 'Todas las fichas de la Casa eliminada se petrifican en Ruinas grises',
    tiles: [
      { q: 0, r: 0, team: 'red', piece: 'SO' },
      { q: 1, r: 0, team: 'red', piece: 'CZ' },
      { q: 3, r: -1, team: 'red', piece: 'EX' },
      { q: 2, r: 0, team: 'ruin', piece: 'SO', stackTop: { team: 'red', piece: 'GI' }, pulse: true },
      { q: 2, r: -1, team: 'ruin', piece: 'EX', pulse: true },
      { q: 3, r: 0, team: 'ruin', piece: 'CZ', pulse: true },
      { q: 2, r: 1, team: 'green', piece: 'BS' },
      { q: 1, r: 1, team: 'green', piece: 'CZ' },
      { q: 1, r: 2, team: 'green', piece: 'SO' },
      { q: 0, r: 2, team: 'green', piece: 'HE' },
    ],
  },
  {
    tag: 'Paso 9 · Cómo Jugar con las Ruinas',
    speech:
      '«Las Ruinas mantienen unido el territorio, pero las fichas vivas NO quedan atrapadas ahí: puedes moverte alrededor, abandonar las Ruinas para ir a atacar al otro Soberano, saltar sobre ellas, escalarlas o usarlas para encerrar 6/6 a tu último rival.»',
    highlightText: 'Tus fichas vivas abandonan, bordean, saltan o escalan sobre las Ruinas',
    tiles: [
      { q: 0, r: 0, team: 'red', piece: 'SO' },
      { q: 1, r: 0, team: 'red', piece: 'CZ' },
      { q: 3, r: -1, team: 'red', piece: 'EX' },
      { q: 2, r: 0, team: 'ruin', piece: 'SO', stackTop: { team: 'red', piece: 'GI' } },
      { q: 2, r: -1, team: 'ruin', piece: 'EX' },
      { q: 3, r: 0, team: 'ruin', piece: 'CZ' },
      { q: 2, r: 1, team: 'green', piece: 'BS' },
      { q: 1, r: 1, team: 'green', piece: 'CZ' },
      { q: 1, r: 2, team: 'green', piece: 'SO' },
      { q: 0, r: 2, team: 'green', piece: 'HE' },
      { q: 2, r: 2, team: 'ok', dashed: true },
      { q: -1, r: 0, team: 'ok', dashed: true },
    ],
    arrows: [
      { from: [3, -1], to: [2, 2], color: '#38bdf8', curve: 34 },
      { from: [2, 1], to: [-1, 0], color: '#f87171', curve: -26 },
    ],
  },
];

const TEAM_STYLES: Record<TileTeam, { fill: string; stroke: string }> = {
  red: { fill: '#b91c1c', stroke: '#f87171' },
  blue: { fill: '#1d4ed8', stroke: '#60a5fa' },
  green: { fill: '#15803d', stroke: '#4ade80' },
  amber: { fill: '#b45309', stroke: '#fbbf24' },
  ruin: { fill: '#3f3f46', stroke: '#94a3b8' },
  ok: { fill: 'rgba(34, 197, 94, 0.24)', stroke: '#22c55e' },
  bad: { fill: 'rgba(239, 68, 68, 0.22)', stroke: '#ef4444' },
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
    const a = ((60 * i - 30) * Math.PI) / 180;
    pts.push(`${(cx + size * Math.cos(a)).toFixed(1)},${(cy + size * Math.sin(a)).toFixed(1)}`);
  }
  return pts.join(' ');
}

export const OracleTutorialModal: React.FC<OracleTutorialModalProps> = ({
  isOpen,
  onClose,
  onOpenPdfManual,
}) => {
  // Steps 0..8 = Live Match Emulation; Step 9 = Final 7-Warrior Movement Table
  const TOTAL_STEPS = MATCH_STEPS.length + 1;
  const [step, setStep] = useState(0);
  const [selectedWarriorIdx, setSelectedWarriorIdx] = useState(0);
  const [dontShowAgain, setDontShowAgain] = useState(true);
  const [autoPlay, setAutoPlay] = useState(false);

  // Optional auto-broadcast playback
  useEffect(() => {
    if (!isOpen || !autoPlay) return;
    if (step >= TOTAL_STEPS - 1) {
      setAutoPlay(false);
      return;
    }
    const timer = setTimeout(() => {
      setStep((s) => Math.min(TOTAL_STEPS - 1, s + 1));
    }, 5200);
    return () => clearTimeout(timer);
  }, [isOpen, autoPlay, step, TOTAL_STEPS]);

  if (!isOpen) return null;

  const isWarriorTableStep = step === MATCH_STEPS.length;
  const currentMatch = !isWarriorTableStep ? MATCH_STEPS[step] : null;
  const currentWarrior = WARRIOR_ROWS[selectedWarriorIdx] ?? WARRIOR_ROWS[0];

  const activeSpeech = isWarriorTableStep
    ? currentWarrior.speech
    : currentMatch?.speech ?? '';

  const activeHeading = isWarriorTableStep
    ? `Tabla de Movimientos · ${currentWarrior.name} (${currentWarrior.type})`
    : currentMatch?.tag ?? '';

  // Compute live full-screen SVG board viewport for the active match step
  const HEX_R = 30;
  const renderLiveFullBoard = () => {
    if (!currentMatch) return null;
    const pts = currentMatch.tiles.map((t) => hexToPt(t.q, t.r, HEX_R));
    const minX = Math.min(...pts.map((p) => p.x)) - 56;
    const maxX = Math.max(...pts.map((p) => p.x)) + 56;
    const minY = Math.min(...pts.map((p) => p.y)) - 56;
    const maxY = Math.max(...pts.map((p) => p.y)) + 56;
    const vbW = Math.max(260, maxX - minX);
    const vbH = Math.max(210, maxY - minY);
    const cxView = (minX + maxX) / 2;
    const cyView = (minY + maxY) / 2;

    return (
      <div className="relative w-full h-full flex flex-col items-center justify-center px-3 pt-14 pb-[215px] sm:pb-[230px]">
        {/* Live Match Broadcast Pill */}
        {currentMatch.highlightText && (
          <div className="mb-2 px-3.5 py-1 rounded-full bg-slate-950/80 border border-amber-500/40 text-[11px] sm:text-xs font-bold text-amber-200 tracking-wide shadow-lg text-center max-w-[92vw]">
            {currentMatch.highlightText}
          </div>
        )}

        <svg
          viewBox={`${cxView - vbW / 2} ${cyView - vbH / 2} ${vbW} ${vbH}`}
          className="w-full max-w-[680px] max-h-[54vh] overflow-visible drop-shadow-[0_12px_32px_rgba(0,0,0,0.85)]"
        >
          {/* Subtle ambient hex grid backdrop */}
          {currentMatch.tiles.map((tile, i) => {
            const { x, y } = hexToPt(tile.q, tile.r, HEX_R);
            const st = TEAM_STYLES[tile.team];
            const hasStack = Boolean(tile.stackTop);
            const topStyle = tile.stackTop ? TEAM_STYLES[tile.stackTop.team] : st;

            return (
              <g key={`${step}-${tile.q},${tile.r}-${i}`} className="animate-fade-in">
                {/* Base drop shadow */}
                <polygon
                  points={hexPoly(x, y + 4, HEX_R - 1.5)}
                  fill="#020617"
                  opacity="0.7"
                />

                {/* Base Hex */}
                <polygon
                  points={hexPoly(x, y, HEX_R - 1.5)}
                  fill={st.fill}
                  stroke={st.stroke}
                  strokeWidth={tile.pulse ? '2.8' : '2'}
                  strokeDasharray={tile.dashed ? '5 3' : undefined}
                  className={tile.pulse ? 'animate-pulse' : undefined}
                />

                {/* Base Official Piece Icon (if not covered by stack) */}
                {tile.piece && !hasStack && (
                  <SvgPieceIcon type={tile.piece} x={x - 16} y={y - 16} size={32} white />
                )}

                {/* Marker text (+ or ✕) on empty candidate hexes */}
                {tile.markerText && (
                  <text
                    x={x}
                    y={y + 6}
                    textAnchor="middle"
                    fill={tile.team === 'bad' ? '#f87171' : '#4ade80'}
                    fontSize="16"
                    fontWeight="900"
                  >
                    {tile.markerText}
                  </text>
                )}

                {/* Elevated Stacked Piece (e.g. Gigante climbing on top!) */}
                {tile.stackTop && (
                  <g transform="translate(0, -7)">
                    <polygon
                      points={hexPoly(x, y + 4, HEX_R - 2)}
                      fill="#020617"
                      opacity="0.75"
                    />
                    <polygon
                      points={hexPoly(x, y, HEX_R - 2)}
                      fill={topStyle.fill}
                      stroke="#fbbf24"
                      strokeWidth="2.4"
                    />
                    <SvgPieceIcon type={tile.stackTop.piece} x={x - 16} y={y - 16} size={32} white />
                  </g>
                )}

                {/* Corner Badge (e.g. 2, 🔒, ☠️) */}
                {tile.badge && (
                  <g transform={`translate(${x + 16}, ${y - 16})`}>
                    <circle r="10" fill={tile.badge.bg} stroke="#050811" strokeWidth="1.8" />
                    <text
                      x="0"
                      y="3.5"
                      textAnchor="middle"
                      fill="#ffffff"
                      fontSize="9.5"
                      fontWeight="900"
                    >
                      {tile.badge.text}
                    </text>
                  </g>
                )}
              </g>
            );
          })}

          {/* Animated Dashed Trajectory Arrows */}
          {currentMatch.arrows?.map((arr, idx) => {
            const p1 = hexToPt(arr.from[0], arr.from[1], HEX_R);
            const p2 = hexToPt(arr.to[0], arr.to[1], HEX_R);
            const mx = (p1.x + p2.x) / 2;
            const my = (p1.y + p2.y) / 2 + (arr.curve ?? -28);
            const dx = p2.x - mx;
            const dy = p2.y - my;
            const d = Math.hypot(dx, dy) || 1;
            const tipX = p2.x - (dx / d) * 10;
            const tipY = p2.y - (dy / d) * 10;
            const endX = tipX - (dx / d) * 6;
            const endY = tipY - (dy / d) * 6;
            const ang = (Math.atan2(dy, dx) * 180) / Math.PI;
            const pathD = `M ${p1.x} ${p1.y} Q ${mx} ${my} ${endX} ${endY}`;

            return (
              <g key={`arrow-${step}-${idx}`}>
                <path
                  d={pathD}
                  fill="none"
                  stroke="#050811"
                  strokeWidth="6"
                  strokeLinecap="round"
                  opacity="0.72"
                />
                <path
                  d={pathD}
                  fill="none"
                  stroke={arr.color}
                  strokeWidth="3.2"
                  strokeDasharray="7 5"
                  strokeLinecap="round"
                  className="trajectory-arc-flow"
                />
                <circle cx={p1.x} cy={p1.y} r="3.6" fill={arr.color} stroke="#050811" strokeWidth="1.2" />
                <g transform={`translate(${tipX},${tipY}) rotate(${ang})`}>
                  <polygon
                    points="5,0 -9,-6.5 -5,0 -9,6.5"
                    fill={arr.color}
                    stroke="#050811"
                    strokeWidth="1.2"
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

  // Final Step (Step 10): Full 7-Warrior Movement Reference Table right over the arena!
  const renderWarriorReferenceTable = () => (
    <div className="relative w-full h-full flex flex-col items-center justify-start px-3 sm:px-6 pt-14 pb-[215px] sm:pb-[230px] overflow-y-auto">
      <div className="w-full max-w-3xl">
        <div className="flex items-center justify-between gap-2 mb-2.5">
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

        <div className="grid grid-cols-1 md:grid-cols-[1fr_185px] gap-3 items-start">
          {/* Interactive 7-Row Movement Table */}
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
                    <p className="text-[10.5px] sm:text-[11px] text-slate-300 leading-snug">
                      {w.summary}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Selected Warrior Portrait Preview (visible on desktop, compact row on mobile) */}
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
          'radial-gradient(circle at 50% 35%, rgba(30, 41, 75, 0.55) 0%, rgba(5, 8, 18, 0.96) 62%, #02040a 100%)',
      }}
    >
      {/* MINIMAL FLOATING TOP BAR (Progress + Auto + Skip — NO modal box!) */}
      <div className="fixed top-0 inset-x-0 z-30 px-3 sm:px-5 py-2.5 flex items-center justify-between gap-2 bg-gradient-to-b from-black/80 via-black/45 to-transparent">
        <div className="flex items-center gap-2">
          <span className="text-[11px] sm:text-xs font-black uppercase tracking-widest text-amber-300">
            ✨ {step + 1} / {TOTAL_STEPS}
          </span>
          {/* Clickable progress dots */}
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

      {/* FULL-SCREEN LIVE BOARD EMULATION OR FINAL 7-WARRIOR TABLE */}
      {isWarriorTableStep ? renderWarriorReferenceTable() : renderLiveFullBoard()}

      {/* BOTTOM COMMENTATOR OVERLAY: ORACLE FACING RIGHT + POINTED SPEECH BUBBLE (NO MODAL BOX!) */}
      <div className="fixed bottom-0 inset-x-0 z-30 pointer-events-none bg-gradient-to-t from-black via-black/85 to-transparent pt-6 pb-3 px-2.5 sm:px-6">
        <div className="max-w-4xl mx-auto flex items-end gap-2 sm:gap-4">

          {/* ORACLE CHARACTER ON BOTTOM-LEFT, MIRRORED TO FACE RIGHT TOWARD HER SPEECH BUBBLE & BOARD */}
          <div className="relative shrink-0 w-24 h-32 sm:w-36 sm:h-48 -mb-2 pointer-events-none">
            <img
              src="/assets/tutorial/oracle_weaver.webp"
              alt="El Oráculo de las Ruinas"
              className="w-full h-full object-contain object-bottom -scale-x-100 drop-shadow-[0_0_24px_rgba(245,158,11,0.45)]"
              style={{
                WebkitMaskImage:
                  'radial-gradient(ellipse 82% 86% at 50% 48%, black 60%, transparent 100%)',
                maskImage:
                  'radial-gradient(ellipse 82% 86% at 50% 48%, black 60%, transparent 100%)',
              }}
            />
          </div>

          {/* COMMENTATOR SPEECH BUBBLE + CONTROLS ON THE RIGHT */}
          <div className="pointer-events-auto flex-1 min-w-0 flex flex-col gap-2">
            {/* Pointed Comic Speech Bubble */}
            <div className="relative rounded-2xl bg-slate-950/92 backdrop-blur-md border-2 border-amber-400/70 px-3.5 py-2.5 sm:px-4 sm:py-3 shadow-[0_10px_35px_rgba(0,0,0,0.85)]">
              {/* Pointer tail toward the Oracle on the left */}
              <div
                className="absolute -left-2.5 bottom-7 w-0 h-0 border-y-[8px] border-y-transparent border-r-[10px] border-r-amber-400/70"
                aria-hidden="true"
              />
              <div
                className="absolute -left-[7px] bottom-7 w-0 h-0 border-y-[6px] border-y-transparent border-r-[8px] border-r-slate-950"
                aria-hidden="true"
              />

              <div className="text-[10px] sm:text-xs font-black uppercase tracking-wider text-amber-300 mb-0.5">
                {activeHeading}
              </div>
              <p className="text-[11.5px] sm:text-[13.5px] leading-snug sm:leading-relaxed text-slate-100 font-medium">
                {activeSpeech}
              </p>
            </div>

            {/* Clean Navigation Controls */}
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
