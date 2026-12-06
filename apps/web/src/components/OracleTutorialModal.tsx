import React, { useEffect, useState } from 'react';
import { PieceType } from '@lcch/engine';
import { PieceIcon } from './PieceIcon';

export interface OracleTutorialModalProps {
  isOpen: boolean;
  onClose: (dontShowAgain?: boolean) => void;
  onOpenPdfManual?: () => void;
}

interface WarriorProfile {
  type: PieceType;
  name: string;
  qty: string;
  role: string;
  speech: string;
  moveSummary: string;
  img: string;
  accent: string;
}

const WARRIORS: WarriorProfile[] = [
  {
    type: 'SO',
    name: 'Soberano',
    qty: '×1',
    role: 'Corazón de tu Casa',
    speech:
      '«El Soberano solo se desliza 1 casilla libre por turno, respetando el paso físico. Protégelo: si sus 6 lados se llenan, muere y tu Casa cae.»',
    moveSummary: 'Desliza 1 paso libre · Si lo rodean 6/6, muere.',
    img: '/assets/tutorial/hero_so.webp',
    accent: '#fbbf24',
  },
  {
    type: 'EX',
    name: 'Explorador',
    qty: '×3',
    role: 'Velocista del Borde',
    speech:
      '«El Explorador se desliza cualquier distancia rodeando el borde libre del territorio. No puede trepar, pero cruza todo el mapa en un solo turno.»',
    moveSummary: 'Desliza sin límite por el perímetro libre.',
    img: '/assets/tutorial/hero_ex.webp',
    accent: '#38bdf8',
  },
  {
    type: 'CZ',
    name: 'Cazador',
    qty: '×3',
    role: 'Salto Directo (1–4)',
    speech:
      '«El Cazador avanza en línea recta hasta 4 pasos sin girar. Puede saltar 1 ficha de altura 1, pero una pila de altura 2 o más detiene su salto.»',
    moveSummary: 'Línea recta 1–4 pasos · Salta altura 1 (no altura 2+).',
    img: '/assets/tutorial/hero_cz.webp',
    accent: '#22d3ee',
  },
  {
    type: 'BS',
    name: 'Bestia',
    qty: '×2',
    role: 'Carga Rompe-Cercos',
    speech:
      '«La Bestia carga en línea recta saltando sobre cualquier fila continua de fichas (mínimo 1) y cae en el primer hueco libre al otro lado, incluso dentro de huecos cerrados.»',
    moveSummary: 'Salta toda una fila continua hasta el 1.er hueco libre.',
    img: '/assets/tutorial/hero_bs.webp',
    accent: '#f87171',
  },
  {
    type: 'GI',
    name: 'Gigante',
    qty: '×2',
    role: 'Escalada y Bloqueo',
    speech:
      '«El Gigante avanza 1 paso o trepa encima de cualquier ficha o pila. Mientras esté arriba, la ficha inferior queda inmovilizada y no puede moverse ni usar poderes.»',
    moveSummary: 'Avanza 1 o trepa pilas · Inmoviliza la ficha de abajo.',
    img: '/assets/tutorial/hero_gi.webp',
    accent: '#f59e0b',
  },
  {
    type: 'HE',
    name: 'Hechicero',
    qty: '×1',
    role: 'Comodín Arcano',
    speech:
      '«En el suelo, el Hechicero copia el movimiento de cualquier ficha superior que esté tocando (viva o ruina), EXCEPTO el Nigromante. Solo trepa si copia a un Gigante.»',
    moveSummary: 'Copia el poder de cualquier ficha adyacente (nunca NI).',
    img: '/assets/tutorial/hero_he.webp',
    accent: '#c084fc',
  },
  {
    type: 'NI',
    name: 'Nigromante',
    qty: '×1',
    role: 'Maestro del Espejo',
    speech:
      '«El Nigromante elige 1 de 3 acciones: deslizar 1 paso; cambiar su lugar con otra ficha que esté tocando (respetando el paso físico para que ambas quepan); o desterrar a la reserva una ficha enemiga sola que no sea Soberano.»',
    moveSummary: 'Desliza 1 · Intercambia (paso físico) · Destierra enemiga sola.',
    img: '/assets/tutorial/hero_ni.webp',
    accent: '#a855f7',
  },
];

interface HexNode {
  q: number;
  r: number;
  fill: string;
  stroke: string;
  label?: string;
  dashed?: boolean;
  stack?: boolean;
  opacity?: number;
}

function hexPt(q: number, r: number, size = 21): { x: number; y: number } {
  return {
    x: size * Math.sqrt(3) * (q + r / 2),
    y: size * 1.5 * r,
  };
}

function hexPolyPoints(cx: number, cy: number, size = 20): string {
  const pts: string[] = [];
  for (let i = 0; i < 6; i++) {
    const a = ((60 * i - 30) * Math.PI) / 180;
    pts.push(`${(cx + size * Math.cos(a)).toFixed(1)},${(cy + size * Math.sin(a)).toFixed(1)}`);
  }
  return pts.join(' ');
}

const MiniHexBoard: React.FC<{
  nodes: HexNode[];
  arrow?: { from: [number, number]; to: [number, number]; color: string; curve?: number; bidir?: boolean };
  caption: string;
}> = ({ nodes, arrow, caption }) => {
  const size = 21;
  const pts = nodes.map((n) => hexPt(n.q, n.r, size));
  const minX = Math.min(...pts.map((p) => p.x)) - 28;
  const maxX = Math.max(...pts.map((p) => p.x)) + 28;
  const minY = Math.min(...pts.map((p) => p.y)) - 28;
  const maxY = Math.max(...pts.map((p) => p.y)) + 28;

  const renderArrow = () => {
    if (!arrow) return null;
    const p1 = hexPt(arrow.from[0], arrow.from[1], size);
    const p2 = hexPt(arrow.to[0], arrow.to[1], size);
    const mx = (p1.x + p2.x) / 2;
    const my = (p1.y + p2.y) / 2 + (arrow.curve ?? -20);
    const dx = p2.x - mx;
    const dy = p2.y - my;
    const d = Math.hypot(dx, dy) || 1;
    const tipX = p2.x - (dx / d) * 6;
    const tipY = p2.y - (dy / d) * 6;
    const endX = tipX - (dx / d) * 4;
    const endY = tipY - (dy / d) * 4;
    const ang = (Math.atan2(dy, dx) * 180) / Math.PI;
    return (
      <g>
        <path
          d={`M ${p1.x} ${p1.y} Q ${mx} ${my} ${endX} ${endY}`}
          fill="none"
          stroke="#050811"
          strokeWidth="4.5"
          strokeLinecap="round"
          opacity="0.7"
        />
        <path
          d={`M ${p1.x} ${p1.y} Q ${mx} ${my} ${endX} ${endY}`}
          fill="none"
          stroke={arrow.color}
          strokeWidth="2.4"
          strokeDasharray="4.5 3.5"
          strokeLinecap="round"
          className="trajectory-arc-flow"
        />
        <circle cx={p1.x} cy={p1.y} r="2.6" fill={arrow.color} stroke="#050811" strokeWidth="0.9" />
        <g transform={`translate(${tipX},${tipY}) rotate(${ang})`}>
          <polygon points="3.5,0 -6.5,-5 -3.8,0 -6.5,5" fill={arrow.color} stroke="#050811" strokeWidth="0.9" />
        </g>
      </g>
    );
  };

  return (
    <div className="w-full rounded-2xl bg-[#050812] border border-amber-500/30 p-3 flex flex-col items-center justify-center">
      <svg
        viewBox={`${minX} ${minY} ${maxX - minX} ${maxY - minY}`}
        className="w-full max-w-[310px] h-[142px] sm:h-[158px]"
      >
        {nodes.map((n, idx) => {
          const { x, y } = hexPt(n.q, n.r, size);
          const cy = n.stack ? y - 4 : y;
          return (
            <g key={`${n.q},${n.r},${idx}`} opacity={n.opacity ?? 1} className="transition-all duration-500">
              {n.stack && (
                <polygon
                  points={hexPolyPoints(x, y + 4, size - 1.5)}
                  fill="#1e293b"
                  stroke="#94a3b8"
                  strokeWidth="1.4"
                />
              )}
              <polygon
                points={hexPolyPoints(x, cy, size - 1.5)}
                fill={n.fill}
                stroke={n.stroke}
                strokeWidth="1.8"
                strokeDasharray={n.dashed ? '4 2.5' : undefined}
              />
              {n.label && (
                <text
                  x={x}
                  y={cy + 3.8}
                  textAnchor="middle"
                  fill="#ffffff"
                  fontSize="9.5"
                  fontWeight="900"
                >
                  {n.label}
                </text>
              )}
            </g>
          );
        })}
        {renderArrow()}
      </svg>
      <div className="mt-1.5 text-[11px] sm:text-xs text-amber-200/90 font-semibold text-center">
        {caption}
      </div>
    </div>
  );
};

const SCENE_TABS = [
  '1. Inicio',
  '2. Territorio',
  '3. Muerte',
  '4. Ruinas',
  '5. Guerreros',
];

export const OracleTutorialModal: React.FC<OracleTutorialModalProps> = ({
  isOpen,
  onClose,
  onOpenPdfManual,
}) => {
  const [scene, setScene] = useState(0);
  const [beat, setBeat] = useState(0);
  const [selectedWarriorIdx, setSelectedWarriorIdx] = useState(0);
  const [dontShowAgain, setDontShowAgain] = useState(true);

  // Automatic live-match step progression inside scenes 0..3 so the board animates like a real match!
  useEffect(() => {
    if (!isOpen || scene === 4) return;
    setBeat(0);
    const t1 = setTimeout(() => setBeat(1), 1600);
    const t2 = setTimeout(() => setBeat(2), 3400);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [scene, isOpen]);

  if (!isOpen) return null;

  const currentWarrior = WARRIORS[selectedWarriorIdx] ?? WARRIORS[0];
  const isLastScene = scene === SCENE_TABS.length - 1;

  // Dynamic Oracle speech bubble narration synced to each live match scene & beat
  const getOracleNarration = (): { heading: string; text: string } => {
    if (scene === 0) {
      if (beat === 0) {
        return {
          heading: 'Comienza la Partida · Apertura',
          text: '«Observa el campo vacío. En Savage Gods no hay tablero fijo: cada Casa entra desplegando 3 fichas iniciales para formar el campo de batalla.»',
        };
      }
      if (beat === 1) {
        return {
          heading: 'Regla del Soberano',
          text: '«Puedes empezar con cualquier ficha, pero tu Soberano (SO) debe entrar dentro de tus 3 primeras —y NUNCA puede colocarse pegado al Soberano enemigo.»',
        };
      }
      return {
        heading: '¡Territorio Listo!',
        text: '«Al completar las 3 fichas de Apertura, en cada turno eliges una sola acción: colocar una ficha nueva (tocando solo tu color) o mover una ya en batalla.»',
      };
    }
    if (scene === 1) {
      if (beat === 0) {
        return {
          heading: 'Ley Inmutable · Un Solo Territorio',
          text: '«Mira cómo se mueve el Explorador Rojo: mientras todas las fichas sigan tocándose formando UN SOLO TERRITORIO, el movimiento es válido.»',
        };
      }
      return {
        heading: '¡Nunca Partas el Territorio!',
        text: '«Pero si una ficha actúa como puente entre dos sectores, queda clavada: jamás puedes moverla ni desterrarla si eso separa el mapa en dos islas.»',
      };
    }
    if (scene === 2) {
      if (beat === 0) {
        return {
          heading: 'El Objetivo de la Guerra',
          text: '«Tu única meta es rodear los 6 lados del Soberano enemigo. Cualquier ficha vecina cuenta para encerrarlo: enemigas, propias o ruinas.»',
        };
      }
      return {
        heading: '¡El Soberano Muere (6/6)!',
        text: '«Cuando la 6.ª casilla alrededor del Soberano queda ocupada, ese Soberano muere al instante y su Casa queda eliminada de la partida.»',
      };
    }
    if (scene === 3) {
      if (beat === 0) {
        return {
          heading: 'Cuando una Casa Cae…',
          text: '«En batallas de 3 o 4 Casas la guerra continúa. Al morir el Soberano Azul, todas sus fichas en el tablero se petrifican al instante en RUINAS grises.»',
        };
      }
      if (beat === 1) {
        return {
          heading: 'Las Ruinas Siguen en Juego',
          text: '«Las Ruinas no se mueven ni pertenecen a nadie, pero mantienen unido el territorio. Tus fichas vivas pueden moverse alrededor de ellas o abandonarlas libremente.»',
        };
      }
      return {
        heading: 'Transita y Úsalas a tu Favor',
        text: '«¡También puedes transitar por las Ruinas! Bestias y Cazadores saltan sobre ellas, Gigantes las escalan, y además cuentan para rodear a los demás Soberanos.»',
      };
    }
    return {
      heading: `${currentWarrior.name} (${currentWarrior.type}) · ${currentWarrior.role}`,
      text: currentWarrior.speech,
    };
  };

  const narration = getOracleNarration();

  const renderLiveStage = () => {
    if (scene === 0) {
      const nodes: HexNode[] = [
        { q: 0, r: 0, fill: '#b91c1c', stroke: '#f87171', label: 'SO' },
        ...(beat >= 1
          ? [
              { q: -1, r: 0, fill: '#b91c1c', stroke: '#f87171', label: 'EX' },
              { q: 1, r: 0, fill: 'rgba(239,68,68,0.22)', stroke: '#ef4444', label: '✕', dashed: true },
              { q: 2, r: 0, fill: '#1d4ed8', stroke: '#60a5fa', label: 'SO' },
            ]
          : [{ q: 1, r: 0, fill: 'rgba(34,197,94,0.2)', stroke: '#22c55e', label: '+', dashed: true }]),
        ...(beat >= 2
          ? [
              { q: -1, r: 1, fill: '#b91c1c', stroke: '#f87171', label: 'CZ' },
              { q: 3, r: 0, fill: '#1d4ed8', stroke: '#60a5fa', label: 'BS' },
              { q: 2, r: 1, fill: '#1d4ed8', stroke: '#60a5fa', label: 'GI' },
            ]
          : []),
      ];
      const cap =
        beat === 0
          ? 'Paso 1: El primer jugador coloca su ficha inicial en el centro.'
          : beat === 1
          ? 'Paso 2: El Soberano enemigo entra separado (✕ nunca pegado a otro SO).'
          : 'Paso 3: Con 3 fichas por Casa desplegadas, ¡comienzan los movimientos!';
      return <MiniHexBoard nodes={nodes} caption={cap} />;
    }

    if (scene === 1) {
      if (beat === 0) {
        return (
          <MiniHexBoard
            nodes={[
              { q: 0, r: 0, fill: '#b91c1c', stroke: '#f87171', label: 'SO' },
              { q: 1, r: 0, fill: '#1d4ed8', stroke: '#60a5fa', label: 'CZ' },
              { q: 0, r: 1, fill: '#b91c1c', stroke: '#f87171', label: 'EX' },
              { q: 1, r: 1, fill: 'rgba(34,197,94,0.26)', stroke: '#22c55e', dashed: true },
            ]}
            arrow={{ from: [0, 1], to: [1, 1], color: '#4ade80', curve: 18 }}
            caption="✅ VÁLIDO: Al mover el Explorador, todo el territorio sigue unido."
          />
        );
      }
      return (
        <MiniHexBoard
          nodes={[
            { q: -1, r: 0, fill: '#b91c1c', stroke: '#f87171', label: 'SO' },
            { q: 0, r: 0, fill: '#dc2626', stroke: '#fbbf24', label: 'EX' },
            { q: 1, r: 0, fill: '#1d4ed8', stroke: '#60a5fa', label: 'SO' },
            { q: 0, r: -1, fill: 'rgba(239,68,68,0.24)', stroke: '#ef4444', label: '✕', dashed: true },
          ]}
          arrow={{ from: [0, 0], to: [0, -1], color: '#f87171', curve: -12 }}
          caption="❌ PROHIBIDO: El Explorador es puente; si sale, despega el territorio en 2 islas."
        />
      );
    }

    if (scene === 2) {
      const surrounded = beat >= 1;
      const nodes: HexNode[] = [
        { q: 0, r: 0, fill: surrounded ? '#7f1d1d' : '#1d4ed8', stroke: surrounded ? '#ef4444' : '#60a5fa', label: surrounded ? '☠️' : 'SO' },
        { q: 1, r: 0, fill: '#b91c1c', stroke: '#f87171', label: 'CZ' },
        { q: -1, r: 0, fill: '#b91c1c', stroke: '#f87171', label: 'GI' },
        { q: 0, r: -1, fill: '#3f3f46', stroke: '#94a3b8', label: 'RU' },
        { q: 1, r: -1, fill: '#15803d', stroke: '#4ade80', label: 'BS' },
        { q: -1, r: 1, fill: '#1d4ed8', stroke: '#60a5fa', label: 'EX' },
        {
          q: 0,
          r: 1,
          fill: surrounded ? '#b45309' : 'rgba(251,191,36,0.22)',
          stroke: '#fbbf24',
          label: surrounded ? 'HE' : '6.ª',
          dashed: !surrounded,
        },
        ...(!surrounded ? [{ q: 1, r: 1, fill: '#b45309', stroke: '#fbbf24', label: 'HE' }] : []),
      ];
      return (
        <MiniHexBoard
          nodes={nodes}
          arrow={!surrounded ? { from: [1, 1], to: [0, 1], color: '#fbbf24', curve: 14 } : undefined}
          caption={
            surrounded
              ? '☠️ 6/6 OCUPADOS: El Soberano muere y su Casa queda eliminada.'
              : 'Al llenar la 6.ª casilla vecina (con cualquier color o ruina), el Soberano muere.'
          }
        />
      );
    }

    if (scene === 3) {
      if (beat === 0) {
        return (
          <MiniHexBoard
            nodes={[
              { q: 0, r: 0, fill: '#3f3f46', stroke: '#94a3b8', label: 'SO' },
              { q: 1, r: 0, fill: '#3f3f46', stroke: '#94a3b8', label: 'EX' },
              { q: 0, r: 1, fill: '#3f3f46', stroke: '#94a3b8', label: 'CZ' },
              { q: -1, r: 0, fill: '#b91c1c', stroke: '#f87171', label: 'GI' },
              { q: 2, r: 0, fill: '#15803d', stroke: '#4ade80', label: 'SO' },
            ]}
            caption="1) La Casa eliminada se petrifica en RUINAS grises fijas en el mapa."
          />
        );
      }
      if (beat === 1) {
        return (
          <MiniHexBoard
            nodes={[
              { q: 0, r: 0, fill: '#3f3f46', stroke: '#94a3b8', label: 'RU' },
              { q: 1, r: 0, fill: '#3f3f46', stroke: '#94a3b8', label: 'RU' },
              { q: -1, r: 0, fill: '#b91c1c', stroke: '#f87171', label: 'EX' },
              { q: 2, r: 0, fill: '#15803d', stroke: '#4ade80', label: 'SO' },
              { q: 1, r: -1, fill: 'rgba(56,189,248,0.22)', stroke: '#38bdf8', dashed: true },
            ]}
            arrow={{ from: [-1, 0], to: [1, -1], color: '#38bdf8', curve: -24 }}
            caption="2) Las fichas vivas pueden moverse alrededor o abandonar las Ruinas libremente."
          />
        );
      }
      return (
        <MiniHexBoard
          nodes={[
            { q: -1, r: 0, fill: '#b91c1c', stroke: '#f87171', label: 'BS' },
            { q: 0, r: 0, fill: '#3f3f46', stroke: '#94a3b8', label: 'RU', stack: true },
            { q: 1, r: 0, fill: '#3f3f46', stroke: '#94a3b8', label: 'RU' },
            { q: 2, r: 0, fill: 'rgba(248,113,113,0.25)', stroke: '#f87171', dashed: true },
            { q: 2, r: -1, fill: '#15803d', stroke: '#4ade80', label: 'SO' },
          ]}
          arrow={{ from: [-1, 0], to: [2, 0], color: '#f87171', curve: -26 }}
          caption="3) Puedes saltar sobre Ruinas, escalarlas con el Gigante o usarlas para cercar."
        />
      );
    }

    // Scene 4 (FINAL): Interactive 7 Warriors Showcase
    return (
      <div className="flex flex-col gap-2.5 animate-fade-in">
        <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
          {WARRIORS.map((w, idx) => {
            const active = idx === selectedWarriorIdx;
            return (
              <button
                key={w.type}
                type="button"
                onClick={() => setSelectedWarriorIdx(idx)}
                className={`flex flex-col items-center justify-center py-1.5 px-1 rounded-xl border transition-all cursor-pointer ${
                  active
                    ? 'bg-amber-500/20 border-amber-400 shadow-[0_0_16px_rgba(245,158,11,0.4)] scale-[1.03]'
                    : 'bg-slate-900/80 border-slate-700/80 hover:border-slate-500 opacity-80 hover:opacity-100'
                }`}
              >
                <PieceIcon type={w.type} size={22} white />
                <span className={`text-[9px] sm:text-[10px] font-black mt-0.5 ${active ? 'text-amber-200' : 'text-slate-300'}`}>
                  {w.type}
                </span>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-[100px_1fr] sm:grid-cols-[136px_1fr] gap-3 items-center rounded-2xl bg-slate-950/90 border border-amber-500/45 p-2.5 sm:p-3">
          <div className="w-full h-32 sm:h-44 rounded-xl overflow-hidden border border-amber-500/50 bg-black">
            <img
              src={currentWarrior.img}
              alt={currentWarrior.name}
              className="w-full h-full object-cover object-top"
            />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <span className="text-sm sm:text-base font-black uppercase text-white">
                {currentWarrior.name} ({currentWarrior.type})
              </span>
              <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-amber-400 text-slate-950">
                {currentWarrior.qty} por Casa
              </span>
            </div>
            <div className="text-[10px] sm:text-xs font-bold uppercase tracking-wider mb-2" style={{ color: currentWarrior.accent }}>
              {currentWarrior.role}
            </div>
            <div className="rounded-xl bg-slate-900/90 border border-white/10 px-2.5 py-2 text-[11px] sm:text-xs text-slate-200 font-semibold">
              {currentWarrior.moveSummary}
            </div>
            {onOpenPdfManual && (
              <button
                type="button"
                onClick={() => {
                  onClose(dontShowAgain);
                  onOpenPdfManual();
                }}
                className="mt-2.5 text-[11px] font-bold text-amber-300 hover:text-amber-200 underline decoration-amber-400/50 cursor-pointer"
              >
                📖 Descargar Manual Ilustrado Completo (PDF)
              </button>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-2.5 sm:p-4 bg-black/88 backdrop-blur-md animate-fade-in">
      <div className="relative w-full max-w-3xl max-h-[94vh] bg-gradient-to-b from-[#0d1326] via-[#080c18] to-[#050811] border-2 border-amber-500/55 rounded-2xl sm:rounded-3xl shadow-[0_0_70px_rgba(245,158,11,0.35)] flex flex-col overflow-hidden">

        {/* TOP STEPPER BAR */}
        <div className="px-3.5 sm:px-5 py-2.5 bg-slate-950/90 border-b border-amber-500/25 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-1 sm:gap-1.5 overflow-x-auto no-scrollbar">
            {SCENE_TABS.map((label, idx) => (
              <button
                key={label}
                type="button"
                onClick={() => setScene(idx)}
                className={`px-2 sm:px-2.5 py-1 rounded-lg text-[10px] sm:text-[11px] font-bold whitespace-nowrap transition-all cursor-pointer ${
                  scene === idx
                    ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 font-black shadow-md'
                    : idx < scene
                    ? 'bg-amber-950/60 text-amber-300 border border-amber-500/30 hover:bg-amber-900/50'
                    : 'bg-slate-900/80 text-slate-400 border border-slate-800 hover:text-slate-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => onClose(dontShowAgain)}
            title="Saltar presentación"
            className="shrink-0 px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white text-[11px] font-bold transition-colors cursor-pointer"
          >
            Saltar ✕
          </button>
        </div>

        {/* MAIN STAGE: ORACLE WITH COMIC SPEECH BUBBLE + LIVE ANIMATED MATCH BOARD */}
        <div className="flex-1 overflow-y-auto p-3.5 sm:p-5 flex flex-col gap-3.5">

          {/* ORACLE CHARACTER + POINTED SPEECH BUBBLE */}
          <div className="flex items-center gap-3 sm:gap-4">
            {/* Oracle Portrait */}
            <div className="relative shrink-0 w-20 h-24 sm:w-28 sm:h-36 rounded-2xl overflow-hidden border-2 border-amber-500/70 bg-[#090d16] shadow-[0_0_26px_rgba(245,158,11,0.4)]">
              <img
                src="/assets/tutorial/oracle_weaver.webp"
                alt="El Oráculo de las Ruinas"
                className="w-full h-full object-cover object-top"
              />
            </div>

            {/* Comic Dialogue Speech Bubble with Pointer Tail */}
            <div className="relative flex-1 min-w-0 rounded-2xl bg-slate-900/95 border-2 border-amber-400/60 px-3.5 py-3 shadow-[0_8px_28px_rgba(0,0,0,0.65)]">
              {/* Left speech bubble pointer triangle */}
              <div
                className="absolute -left-2.5 top-1/2 -translate-y-1/2 w-0 h-0 border-y-[8px] border-y-transparent border-r-[10px] border-r-amber-400/60"
                aria-hidden="true"
              />
              <div
                className="absolute -left-[7px] top-1/2 -translate-y-1/2 w-0 h-0 border-y-[6px] border-y-transparent border-r-[8px] border-r-slate-900"
                aria-hidden="true"
              />

              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="text-[10px] sm:text-xs font-black uppercase tracking-wider text-amber-300">
                  ✨ {narration.heading}
                </span>
                {scene < 4 && (
                  <button
                    type="button"
                    onClick={() => setBeat((b) => (b + 1) % (scene === 1 || scene === 2 ? 2 : 3))}
                    className="text-[10px] font-bold text-sky-300 hover:text-sky-200 cursor-pointer shrink-0"
                    title="Repetir o avanzar paso de esta escena"
                  >
                    ↻ Paso
                  </button>
                )}
              </div>
              <p className="text-xs sm:text-[13.5px] leading-relaxed text-slate-100 font-medium">
                {narration.text}
              </p>
            </div>
          </div>

          {/* LIVE MATCH ANIMATED BOARD / WARRIOR GALLERY */}
          {renderLiveStage()}
        </div>

        {/* BOTTOM NAVIGATION BAR */}
        <div className="px-3.5 sm:px-5 py-3 bg-slate-950/95 border-t border-amber-500/25 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <label className="flex items-center gap-2 text-[11px] text-slate-400 hover:text-slate-200 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={dontShowAgain}
              onChange={(e) => setDontShowAgain(e.target.checked)}
              className="rounded border-slate-600 bg-slate-900 accent-amber-500 cursor-pointer"
            />
            <span>No mostrar al iniciar</span>
          </label>

          <div className="flex items-center gap-2 ml-auto">
            {scene > 0 && (
              <button
                type="button"
                onClick={() => setScene((s) => Math.max(0, s - 1))}
                className="px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-bold transition-colors cursor-pointer"
              >
                ← Anterior
              </button>
            )}

            {!isLastScene ? (
              <button
                type="button"
                onClick={() => setScene((s) => Math.min(SCENE_TABS.length - 1, s + 1))}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 text-xs font-black uppercase tracking-wider shadow-lg transition-all cursor-pointer"
              >
                Siguiente →
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setScene(0);
                  onClose(dontShowAgain);
                }}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 via-amber-400 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 text-xs font-black uppercase tracking-wider shadow-[0_0_24px_rgba(245,158,11,0.6)] transition-all cursor-pointer"
              >
                ⚔️ ¡Entendido, a la Batalla!
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
