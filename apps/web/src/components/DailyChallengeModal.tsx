import React, { useMemo, useState } from 'react';
import { PieceType } from '@lcch/engine';
import { SvgPieceIcon } from './PieceIcon';
import { PlayerProgress, getTodayIsoDate, isTodayDailySolved } from '../utils/playerProgress';

export interface DailyChallengeModalProps {
  isOpen: boolean;
  onClose: () => void;
  progress: PlayerProgress;
  onSolveDaily: () => void;
}

interface PuzzleTile {
  q: number;
  r: number;
  team: 'player' | 'enemy' | 'ruin';
  piece: PieceType;
  isMover?: boolean;
}

interface DailyPuzzle {
  id: string;
  title: string;
  motif: string;
  hint: string;
  solutionText: string;
  tiles: PuzzleTile[];
  candidateTargets: Array<{ q: number; r: number }>;
  solutionTarget: { q: number; r: number };
}

// 6 hand-verified 1-move 6/6 tactical puzzles (100% legal geometry, real Savage Gods tactics!)
const DAILY_PUZZLES: DailyPuzzle[] = [
  {
    id: 'p1-ex-border',
    title: 'Cerco por el Borde',
    motif: 'Explorador (EX)',
    hint: '«Tu Explorador recorre cualquier distancia por el borde libre. Rodea el territorio y cierra el 6.º lado del Soberano enemigo.»',
    solutionText: '¡Exacto! El Explorador rodeó todo el borde libre para sellar el 6/6.',
    tiles: [
      { q: -1, r: 0, team: 'player', piece: 'EX', isMover: true },
      { q: 0, r: 0, team: 'player', piece: 'SO' },
      { q: 1, r: 0, team: 'player', piece: 'CZ' },
      { q: 2, r: 0, team: 'enemy', piece: 'SO' },
      { q: 2, r: -1, team: 'enemy', piece: 'EX' },
      { q: 3, r: -1, team: 'player', piece: 'GI' },
      { q: 3, r: 0, team: 'enemy', piece: 'CZ' },
      { q: 2, r: 1, team: 'ruin', piece: 'BS' },
    ],
    candidateTargets: [
      { q: 1, r: 1 }, // WINNING 6/6!
      { q: 0, r: -1 },
      { q: 1, r: -1 },
      { q: 3, r: 1 },
    ],
    solutionTarget: { q: 1, r: 1 },
  },
  {
    id: 'p2-bs-jump',
    title: 'Salto Mortal de la Bestia',
    motif: 'Bestia (BS)',
    hint: '«La Bestia salta en línea recta sobre toda una fila continua de fichas al primer hueco vacío. ¡Aterriza en el 6.º lado del Soberano!»',
    solutionText: '¡Brutal! La Bestia voló sobre 3 fichas en línea recta para sellar el 6/6.',
    tiles: [
      { q: -1, r: 0, team: 'player', piece: 'BS', isMover: true },
      { q: 0, r: 0, team: 'player', piece: 'CZ' },
      { q: 1, r: 0, team: 'ruin', piece: 'EX' },
      { q: 2, r: 0, team: 'enemy', piece: 'GI' },
      { q: 0, r: -1, team: 'player', piece: 'SO' },
      { q: 4, r: 0, team: 'enemy', piece: 'SO' },
      { q: 4, r: -1, team: 'enemy', piece: 'EX' },
      { q: 5, r: -1, team: 'player', piece: 'CZ' },
      { q: 5, r: 0, team: 'enemy', piece: 'CZ' },
      { q: 4, r: 1, team: 'ruin', piece: 'GI' },
      { q: 3, r: 1, team: 'player', piece: 'HE' },
    ],
    candidateTargets: [
      { q: 3, r: 0 }, // WINNING 6/6 (straight line r=0 over 0,0 / 1,0 / 2,0)!
      { q: -2, r: 0 },
      { q: 2, r: -1 },
      { q: 3, r: -1 },
    ],
    solutionTarget: { q: 3, r: 0 },
  },
  {
    id: 'p3-ruins-trap',
    title: 'Trampa entre Ruinas',
    motif: 'Cazador (CZ) + Ruinas',
    hint: '«Las Ruinas grises también cuentan para rodear 6/6. Usa a tu Cazador para saltar y ocupar el último hueco junto al Soberano enemigo.»',
    solutionText: '¡Maestro de las Ruinas! Las Ruinas mantuvieron el cerco mientras tu Cazador cerró el 6/6.',
    tiles: [
      { q: 0, r: 0, team: 'player', piece: 'SO' },
      { q: 1, r: 0, team: 'ruin', piece: 'CZ' },
      { q: 2, r: 0, team: 'enemy', piece: 'SO' },
      { q: 2, r: -1, team: 'ruin', piece: 'EX' },
      { q: 3, r: -1, team: 'ruin', piece: 'GI' },
      { q: 3, r: 0, team: 'enemy', piece: 'BS' },
      { q: 2, r: 1, team: 'player', piece: 'EX' },
      { q: 0, r: 2, team: 'player', piece: 'CZ', isMover: true },
      { q: 1, r: 2, team: 'player', piece: 'GI' },
    ],
    candidateTargets: [
      { q: 1, r: 1 }, // WINNING 6/6!
      { q: 0, r: 1 },
      { q: 2, r: 2 },
      { q: -1, r: 2 },
    ],
    solutionTarget: { q: 1, r: 1 },
  },
  {
    id: 'p4-gi-step',
    title: 'Paso Decisivo del Gigante',
    motif: 'Gigante (GI)',
    hint: '«Tu Gigante solo avanza 1 paso, pero está justo al lado del último hueco libre del Soberano enemigo. ¡Cierra el 6/6 sin romper Un Solo Territorio!»',
    solutionText: '¡Golpe aplastante! El Gigante cerró el 6.º lado manteniendo unido el Territorio.',
    tiles: [
      { q: 0, r: 0, team: 'player', piece: 'SO' },
      { q: 1, r: 0, team: 'player', piece: 'EX' },
      { q: 2, r: 0, team: 'enemy', piece: 'SO' },
      { q: 2, r: -1, team: 'enemy', piece: 'CZ' },
      { q: 3, r: -1, team: 'player', piece: 'BS' },
      { q: 3, r: 0, team: 'enemy', piece: 'EX' },
      { q: 1, r: 1, team: 'player', piece: 'CZ' },
      { q: 3, r: 1, team: 'player', piece: 'GI', isMover: true },
    ],
    candidateTargets: [
      { q: 2, r: 1 }, // WINNING 6/6!
      { q: 4, r: 0 },
      { q: 4, r: 1 },
      { q: 2, r: 2 },
    ],
    solutionTarget: { q: 2, r: 1 },
  },
  {
    id: 'p5-he-copy',
    title: 'Espejo del Hechicero',
    motif: 'Hechicero (HE)',
    hint: '«Tu Hechicero está tocando a una Bestia: copia su salto en línea recta sobre la fila horizontal para cerrar el 6/6.»',
    solutionText: '¡Jugada brillante! El Hechicero copió a la Bestia y cerró el 6/6 por el aire.',
    tiles: [
      { q: 0, r: 0, team: 'player', piece: 'HE', isMover: true },
      { q: 0, r: -1, team: 'player', piece: 'BS' },
      { q: -1, r: 0, team: 'player', piece: 'SO' },
      { q: 1, r: 0, team: 'enemy', piece: 'CZ' },
      { q: 2, r: 0, team: 'ruin', piece: 'GI' },
      { q: 4, r: 0, team: 'enemy', piece: 'SO' },
      { q: 4, r: -1, team: 'enemy', piece: 'EX' },
      { q: 5, r: -1, team: 'player', piece: 'EX' },
      { q: 5, r: 0, team: 'enemy', piece: 'BS' },
      { q: 4, r: 1, team: 'player', piece: 'CZ' },
      { q: 3, r: 1, team: 'ruin', piece: 'EX' },
    ],
    candidateTargets: [
      { q: 3, r: 0 }, // WINNING 6/6!
      { q: 1, r: -1 },
      { q: 0, r: 1 },
      { q: 2, r: -1 },
    ],
    solutionTarget: { q: 3, r: 0 },
  },
  {
    id: 'p6-ni-slide',
    title: 'Sello del Nigromante',
    motif: 'Nigromante (NI)',
    hint: '«El Nigromante puede deslizarse 1 paso libre para cerrar el último hueco alrededor del Soberano enemigo.»',
    solutionText: '¡Soberano condenado! El Nigromante selló el 6/6 con precisión quirúrgica.',
    tiles: [
      { q: 0, r: 0, team: 'player', piece: 'SO' },
      { q: 1, r: 0, team: 'player', piece: 'GI' },
      { q: 2, r: 0, team: 'enemy', piece: 'SO' },
      { q: 3, r: -1, team: 'enemy', piece: 'CZ' },
      { q: 3, r: 0, team: 'enemy', piece: 'BS' },
      { q: 2, r: 1, team: 'ruin', piece: 'EX' },
      { q: 1, r: 1, team: 'player', piece: 'EX' },
      { q: 1, r: -1, team: 'player', piece: 'NI', isMover: true },
    ],
    candidateTargets: [
      { q: 2, r: -1 }, // WINNING 6/6!
      { q: 0, r: -1 },
      { q: 1, r: -2 },
      { q: 2, r: -2 },
    ],
    solutionTarget: { q: 2, r: -1 },
  },
];

function getDailyPuzzleIndex(): number {
  const today = getTodayIsoDate();
  let hash = 0;
  for (let i = 0; i < today.length; i++) {
    hash = (hash * 31 + today.charCodeAt(i)) >>> 0;
  }
  return hash % DAILY_PUZZLES.length;
}

function hexToPt(q: number, r: number, size: number) {
  return { x: size * Math.sqrt(3) * (q + r / 2), y: size * 1.5 * r };
}

function hexPoly(cx: number, cy: number, size: number) {
  const pts: string[] = [];
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 180) * (60 * i - 30);
    pts.push(`${(cx + size * Math.cos(a)).toFixed(1)},${(cy + size * Math.sin(a)).toFixed(1)}`);
  }
  return pts.join(' ');
}

export const DailyChallengeModal: React.FC<DailyChallengeModalProps> = ({
  isOpen,
  onClose,
  progress,
  onSolveDaily,
}) => {
  const dailyIdx = useMemo(() => getDailyPuzzleIndex(), []);
  const [puzzleIdx, setPuzzleIdx] = useState(dailyIdx);
  const [status, setStatus] = useState<'idle' | 'wrong' | 'solved'>('idle');
  const [copiedShare, setCopiedShare] = useState(false);

  if (!isOpen) return null;

  const puzzle = DAILY_PUZZLES[puzzleIdx]!;
  const isOfficialDaily = puzzleIdx === dailyIdx;
  const alreadySolvedToday = isTodayDailySolved(progress);

  const size = 36;
  const allCoords = [
    ...puzzle.tiles.map((t) => ({ q: t.q, r: t.r })),
    ...puzzle.candidateTargets,
  ];
  const pts = allCoords.map((c) => hexToPt(c.q, c.r, size));
  const minX = Math.min(...pts.map((p) => p.x)) - size * 1.4;
  const maxX = Math.max(...pts.map((p) => p.x)) + size * 1.4;
  const minY = Math.min(...pts.map((p) => p.y)) - size * 1.4;
  const maxY = Math.max(...pts.map((p) => p.y)) + size * 1.4;

  const handlePickTarget = (q: number, r: number) => {
    if (status === 'solved') return;
    if (q === puzzle.solutionTarget.q && r === puzzle.solutionTarget.r) {
      setStatus('solved');
      if (isOfficialDaily && !alreadySolvedToday) {
        onSolveDaily();
      }
    } else {
      setStatus('wrong');
    }
  };

  const handleShareDaily = () => {
    const text = `🔥 SAVAGE GODS · Reto Diario (${getTodayIsoDate()}) resuelto: "${puzzle.title}" en 1 jugada! 👑\nRacha activa: 🔥 ${Math.max(progress.dailyStreak, 1)} días.\n¿Puedes resolver el Mate 6/6 de hoy? 👉 https://web-rho-khaki-68.vercel.app/`;
    try {
      navigator.clipboard?.writeText(text);
    } catch {}
    setCopiedShare(true);
    window.setTimeout(() => setCopiedShare(false), 2400);
  };

  return (
    <div className="fixed inset-0 z-[75] flex items-center justify-center bg-black/88 backdrop-blur-md p-3 sm:p-5 animate-fade-in">
      <div className="bg-slate-950 border-2 border-emerald-500/50 rounded-2xl max-w-2xl w-full max-h-[92vh] flex flex-col shadow-[0_20px_60px_rgba(0,0,0,0.95)] overflow-hidden">
        {/* Header */}
        <div className="px-4 sm:px-5 py-3 border-b border-slate-800 bg-gradient-to-r from-slate-950 via-emerald-950/35 to-slate-950 flex items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-base sm:text-lg font-black uppercase tracking-wider text-emerald-300">
                🔥 {isOfficialDaily ? 'Reto Diario del Oráculo' : 'Práctica Táctica 6/6'}
              </span>
              <span className="px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/50 text-amber-200 text-[10px] font-black">
                🔥 Racha: {progress.dailyStreak}
              </span>
            </div>
            <p className="text-[11px] text-slate-400">
              {puzzle.title} · Pieza clave: <strong className="text-white">{puzzle.motif}</strong>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white font-bold text-sm cursor-pointer"
            aria-label="Cerrar Reto Diario"
          >
            ✕
          </button>
        </div>

        {/* Interactive Puzzle Board */}
        <div className="p-3 sm:p-4 overflow-y-auto flex flex-col items-center gap-3">
          <div className="w-full rounded-xl bg-slate-900/85 border border-slate-800 px-3.5 py-2 text-xs text-slate-200 text-center">
            {status === 'solved' ? (
              <span className="text-emerald-300 font-bold">✅ {puzzle.solutionText}</span>
            ) : status === 'wrong' ? (
              <span className="text-red-300 font-bold">
                ❌ Esa casilla no cierra el 6/6 del Soberano azul. ¡Intenta otra casilla verde!
              </span>
            ) : (
              <span>
                Toca la <strong className="text-emerald-300">casilla verde</strong> donde tu pieza brillante (borde dorado) logra{' '}
                <strong className="text-amber-300">Mate 6/6 en 1 jugada</strong>.
              </span>
            )}
          </div>

          <svg
            viewBox={`${minX.toFixed(1)} ${minY.toFixed(1)} ${(maxX - minX).toFixed(1)} ${(maxY - minY).toFixed(1)}`}
            className="w-full max-w-md max-h-[42vh] drop-shadow-[0_12px_28px_rgba(0,0,0,0.85)]"
            role="img"
            aria-label={`Puzzle ${puzzle.title}`}
          >
            {/* Existing board tiles */}
            {puzzle.tiles.map((t, idx) => {
              const p = hexToPt(t.q, t.r, size);
              const fill = t.team === 'player' ? '#b91c1c' : t.team === 'enemy' ? '#1d4ed8' : '#3f3f46';
              const stroke = t.isMover ? '#fbbf24' : t.team === 'player' ? '#f87171' : t.team === 'enemy' ? '#60a5fa' : '#94a3b8';
              return (
                <g key={`tile-${idx}`}>
                  {t.isMover && (
                    <polygon
                      points={hexPoly(p.x, p.y, size * 1.07)}
                      fill="none"
                      stroke="#fbbf24"
                      strokeWidth="2.8"
                      strokeDasharray="6 4"
                    />
                  )}
                  <polygon points={hexPoly(p.x, p.y, size * 0.94)} fill={fill} stroke={stroke} strokeWidth="2.4" />
                  <SvgPieceIcon type={t.piece} x={p.x - 17} y={p.y - 17} size={34} white />
                </g>
              );
            })}

            {/* Clickable candidate destination hexes */}
            {puzzle.candidateTargets.map((c, idx) => {
              const p = hexToPt(c.q, c.r, size);
              const isSolution = c.q === puzzle.solutionTarget.q && c.r === puzzle.solutionTarget.r;
              const showSolvedHere = status === 'solved' && isSolution;
              return (
                <g
                  key={`cand-${idx}`}
                  onClick={() => handlePickTarget(c.q, c.r)}
                  className="cursor-pointer hover:opacity-95"
                >
                  <polygon
                    points={hexPoly(p.x, p.y, size * 0.94)}
                    fill={showSolvedHere ? 'rgba(34, 197, 94, 0.65)' : 'rgba(34, 197, 94, 0.24)'}
                    stroke={showSolvedHere ? '#86efac' : '#22c55e'}
                    strokeWidth="2.6"
                    strokeDasharray={showSolvedHere ? undefined : '6 4'}
                  />
                  <text
                    x={p.x}
                    y={p.y + 6}
                    textAnchor="middle"
                    fill="#dcfce7"
                    fontSize={showSolvedHere ? '15' : '16'}
                    fontWeight="900"
                    fontFamily="system-ui, sans-serif"
                  >
                    {showSolvedHere ? '6/6 ✓' : '?'}
                  </text>
                </g>
              );
            })}
          </svg>

          {/* Oracle Hint */}
          <div className="w-full rounded-xl bg-amber-950/35 border border-amber-500/40 px-3.5 py-2.5 text-[11.5px] text-amber-100 leading-snug">
            <strong className="text-amber-300 uppercase text-[10px] block mb-0.5">Pista del Oráculo</strong>
            {puzzle.hint}
          </div>

          {/* Action Footer */}
          <div className="w-full flex flex-wrap items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                setPuzzleIdx((i) => (i + 1) % DAILY_PUZZLES.length);
                setStatus('idle');
              }}
              className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-bold cursor-pointer"
            >
              🎲 Otro Puzzle de Práctica
            </button>

            {status === 'solved' && (
              <button
                type="button"
                onClick={handleShareDaily}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 text-xs font-black uppercase tracking-wider shadow-lg cursor-pointer"
              >
                {copiedShare ? '✅ ¡Texto copiado!' : '📲 Compartir en WhatsApp'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
