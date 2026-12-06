import React, { useState } from 'react';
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
  rule: string;
  tip: string;
  img: string;
  accent: string;
}

const WARRIORS: WarriorProfile[] = [
  {
    type: 'SO',
    name: 'Soberano',
    qty: '×1',
    role: 'Corazón de tu Casa',
    rule: 'Se desliza exactamente 1 casilla libre alrededor del territorio, respetando el paso físico.',
    tip: 'Si sus 6 lados quedan ocupados (por enemigos, aliados o ruinas), tu Casa cae al instante. ¡Muévelo antes de quedar 5/6!',
    img: '/assets/tutorial/hero_so.webp',
    accent: '#fbbf24',
  },
  {
    type: 'EX',
    name: 'Explorador',
    qty: '×3',
    role: 'Flanqueo Perimetral',
    rule: 'Se desliza cualquier distancia por todo el borde exterior libre del territorio. No puede trepar.',
    tip: 'Ideal para cruzar el tablero en un solo turno, rodear al Soberano enemigo o clavar piezas clave.',
    img: '/assets/tutorial/hero_ex.webp',
    accent: '#38bdf8',
  },
  {
    type: 'CZ',
    name: 'Cazador',
    qty: '×3',
    role: 'Emboscada en Línea Recta',
    rule: 'Avanza en línea recta hasta 4 pasos sin girar. Salta 1 sola pila de altura 1 (una pila de altura 2+ lo frena).',
    tip: 'Atraviesa barreras de una sola ficha para caer justo al lado del Soberano rival.',
    img: '/assets/tutorial/hero_cz.webp',
    accent: '#22d3ee',
  },
  {
    type: 'BS',
    name: 'Bestia',
    qty: '×2',
    role: 'Salto Rompe-Cercos',
    rule: 'Carga en línea recta saltando sobre cualquier cantidad de fichas contiguas (mínimo 1) al 1.er hueco libre al otro lado.',
    tip: 'Ignora el paso físico: puede saltar directo al interior de un hueco cerrado para rematar un Fatality 6/6.',
    img: '/assets/tutorial/hero_bs.webp',
    accent: '#f87171',
  },
  {
    type: 'GI',
    name: 'Gigante',
    qty: '×2',
    role: 'Escalada e Inmovilización',
    rule: 'Avanza 1 paso o trepa encima de cualquier ficha/pila. Desde arriba camina 1 paso sobre pilas o baja a un espacio libre.',
    tip: 'La ficha que queda debajo no puede moverse ni usar poderes. ¡Súbelo sobre el Soberano rival para impedirle escapar!',
    img: '/assets/tutorial/hero_gi.webp',
    accent: '#f59e0b',
  },
  {
    type: 'HE',
    name: 'Hechicero',
    qty: '×1',
    role: 'Comodín Arcano',
    rule: 'En el suelo copia el movimiento de la ficha superior de cualquier casilla adyacente (viva o ruina), EXCEPTO el Nigromante.',
    tip: 'Colócalo junto a una Bestia o Explorador para obtener ataques sorpresa. Solo trepa si copia a un Gigante.',
    img: '/assets/tutorial/hero_he.webp',
    accent: '#c084fc',
  },
  {
    type: 'NI',
    name: 'Nigromante',
    qty: '×1',
    role: 'Maestro del Espejo',
    rule: 'En el suelo elige: (A) desliza 1 paso, (B) intercambia su lugar con una ficha adyacente (respetando el paso físico), o (C) destierra a la reserva una enemiga sola (no Soberano).',
    tip: 'Intercambia con piezas clave o arrastra al Soberano enemigo hacia una trampa mortal.',
    img: '/assets/tutorial/hero_ni.webp',
    accent: '#a855f7',
  },
];

const SCENE_TITLES = [
  '1. Objetivo',
  '2. Territorio',
  '3. Movimientos',
  '4. Guerreros',
  '5. Fatality',
];

const ORACLE_SPEECHES = [
  '«Bienvenido a Savage Gods, estratega. Cuatro Casas Elementales luchan sin tablero fijo ni azar. Tu misión es una sola: rodear los 6 lados del Soberano enemigo para reclamar la corona.»',
  '«Antes de mover, cada Casa coloca 3 fichas de Apertura —tu Soberano debe entrar dentro de esas 3, nunca pegado a otro Soberano—. Y recuerda mi ley inmutable: todas las fichas forman UN SOLO TERRITORIO. Jamás puedes mover una ficha si eso parte el mapa en dos islas.»',
  '«En tu turno haces una sola acción: colocar una ficha nueva (tocando solo tu color) o mover una ya en batalla. Todos los guerreros dominan una de estas tres artes de desplazamiento:»',
  '«Cada Casa comanda exactamente 13 fichas repartidas en 7 clases de guerreros. Toca cada emblema para revelarte su poder y cómo sacarle ventaja en la guerra:»',
  '«Al rodear 4 o 5 lados, el Soberano enemigo entra en alerta. Al cerrar el 6.º lado, desatas un Fatality y toda su Casa se petrifica en Ruinas grises: tus fichas vivas pueden rodearlas, saltarlas, escalarlas o abandonarlas, ¡y también cuentan para rodear a otros Soberanos!»',
];

export const OracleTutorialModal: React.FC<OracleTutorialModalProps> = ({
  isOpen,
  onClose,
  onOpenPdfManual,
}) => {
  const [scene, setScene] = useState(0);
  const [selectedWarriorIdx, setSelectedWarriorIdx] = useState(0);
  const [dontShowAgain, setDontShowAgain] = useState(true);

  if (!isOpen) return null;

  const currentWarrior = WARRIORS[selectedWarriorIdx] ?? WARRIORS[0];
  const isLastScene = scene === SCENE_TITLES.length - 1;

  const handleFinish = () => {
    setScene(0);
    onClose(dontShowAgain);
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-2.5 sm:p-4 bg-black/88 backdrop-blur-md animate-fade-in">
      <div className="relative w-full max-w-3xl max-h-[94vh] bg-gradient-to-b from-[#0d1326] via-[#080c18] to-[#050811] border-2 border-amber-500/55 rounded-2xl sm:rounded-3xl shadow-[0_0_70px_rgba(245,158,11,0.35)] flex flex-col overflow-hidden">

        {/* TOP STEPPER BAR */}
        <div className="px-3.5 sm:px-5 py-2.5 bg-slate-950/90 border-b border-amber-500/25 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-1 sm:gap-1.5 overflow-x-auto no-scrollbar">
            {SCENE_TITLES.map((label, idx) => (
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

        {/* MAIN VISUAL-NOVEL CONTENT AREA */}
        <div className="flex-1 overflow-y-auto p-3.5 sm:p-5 flex flex-col gap-3.5">

          {/* ORACLE NARRATOR DIALOGUE HEADER (Visual Novel Style) */}
          <div className="flex items-start gap-3 sm:gap-4 bg-slate-950/80 border border-amber-500/35 rounded-2xl p-3 sm:p-3.5 shadow-inner">
            {/* Oracle Portrait */}
            <div className="relative shrink-0 w-20 h-24 sm:w-28 sm:h-36 rounded-xl overflow-hidden border-2 border-amber-500/60 bg-[#090d16] shadow-[0_0_24px_rgba(245,158,11,0.35)]">
              <img
                src="/assets/tutorial/oracle_weaver.webp"
                alt="El Oráculo de las Ruinas"
                className="w-full h-full object-cover object-top"
              />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-6 bg-gradient-to-t from-black/85 to-transparent" />
            </div>

            {/* Dialogue Text */}
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-1.5 mb-1">
                <span className="text-[10px] sm:text-xs font-black uppercase tracking-widest text-amber-300">
                  El Oráculo de las Ruinas
                </span>
                <span className="text-[9px] sm:text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/35 text-amber-200">
                  La Tejedora del Destino
                </span>
              </div>
              <p className="text-xs sm:text-[13.5px] leading-relaxed text-slate-100 font-medium">
                {ORACLE_SPEECHES[scene]}
              </p>
            </div>
          </div>

          {/* SCENE-SPECIFIC VISUAL STAGE */}
          {scene === 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 animate-fade-in">
              {/* 4 Elemental Houses */}
              <div className="rounded-2xl bg-slate-900/75 border border-slate-700/70 p-3.5">
                <div className="text-[10px] font-black uppercase tracking-wider text-amber-400 mb-2">
                  Las 4 Casas Elementales
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { name: 'Casa Roja', sub: 'Herrero Forjador', col: 'border-red-500/60 text-red-300 bg-red-950/30' },
                    { name: 'Casa Azul', sub: 'Señor del Mar', col: 'border-sky-500/60 text-sky-300 bg-sky-950/30' },
                    { name: 'Casa Verde', sub: 'Emperatriz Fúngica', col: 'border-emerald-500/60 text-emerald-300 bg-emerald-950/30' },
                    { name: 'Casa Ámbar', sub: 'Coloso de Magma', col: 'border-amber-500/60 text-amber-300 bg-amber-950/30' },
                  ].map((h) => (
                    <div key={h.name} className={`rounded-xl border px-2.5 py-2 ${h.col}`}>
                      <div className="text-xs font-black">{h.name}</div>
                      <div className="text-[10px] text-slate-300">{h.sub}</div>
                    </div>
                  ))}
                </div>
                <p className="mt-2.5 text-[11px] text-slate-300">
                  Todas las Casas tienen las <strong>mismas 13 fichas</strong>: gana la pura estrategia, sin dados ni suerte.
                </p>
              </div>

              {/* Objective 6/6 visual */}
              <div className="rounded-2xl bg-slate-900/75 border border-amber-500/40 p-3.5 flex flex-col justify-between">
                <div>
                  <div className="text-[10px] font-black uppercase tracking-wider text-rose-400 mb-1.5">
                    Condición de Victoria · 6 de 6
                  </div>
                  <p className="text-xs text-slate-200 leading-relaxed mb-3">
                    Cuando las <strong>6 casillas vecinas</strong> de un Soberano quedan ocupadas —por fichas enemigas, propias o ruinas—, su Casa cae eliminada con un <strong>Fatality</strong>.
                  </p>
                </div>
                <div className="rounded-xl bg-amber-500/12 border border-amber-400/40 px-3 py-2 text-[11px] text-amber-200 font-semibold">
                  💡 ¡Cuidado! Tus propias fichas también cuentan para rodear a tu Soberano. Deja siempre una salida libre.
                </div>
              </div>
            </div>
          )}

          {scene === 1 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 animate-fade-in">
              {/* Valid Connected Territory */}
              <div className="rounded-2xl bg-slate-950/85 border border-emerald-500/55 p-3 text-center">
                <div className="text-xs font-black text-emerald-400 mb-1">✅ TERRITORIO UNIDO (VÁLIDO)</div>
                <svg viewBox="-68 -48 136 96" className="w-44 h-28 mx-auto">
                  {/* Red SO */}
                  <polygon points="-24,-10 -9,-19 6,-10 6,8 -9,17 -24,8" fill="#b91c1c" stroke="#f87171" strokeWidth="1.6" />
                  {/* Blue CZ */}
                  <polygon points="8,-10 23,-19 38,-10 38,8 23,17 8,8" fill="#1d4ed8" stroke="#60a5fa" strokeWidth="1.6" />
                  {/* Red EX moving */}
                  <polygon points="-8,18 7,9 22,18 22,36 7,45 -8,36" fill="#b91c1c" stroke="#f87171" strokeWidth="1.6" />
                  {/* Target green dashed */}
                  <polygon points="24,18 39,9 54,18 54,36 39,45 24,36" fill="rgba(34,197,94,0.25)" stroke="#22c55e" strokeWidth="1.8" strokeDasharray="4 2.5" />
                  {/* Dashed arrow */}
                  <path d="M 10 28 Q 24 40 34 30" fill="none" stroke="#4ade80" strokeWidth="2.4" strokeDasharray="4 3" strokeLinecap="round" />
                  <polygon points="40,26 30,27 34,30 33,35" fill="#4ade80" />
                  <text x="-9" y="2" textAnchor="middle" fill="#fff" fontSize="9" fontWeight="900">SO</text>
                  <text x="23" y="2" textAnchor="middle" fill="#fff" fontSize="9" fontWeight="900">CZ</text>
                  <text x="7" y="30" textAnchor="middle" fill="#fff" fontSize="9" fontWeight="900">EX</text>
                </svg>
                <p className="text-[11px] text-slate-300">
                  Al mover el Explorador, todas las demás fichas siguen tocándose entre sí.
                </p>
              </div>

              {/* Forbidden Split Territory */}
              <div className="rounded-2xl bg-slate-950/85 border border-rose-500/55 p-3 text-center">
                <div className="text-xs font-black text-rose-400 mb-1">❌ DIVIDE EL TERRITORIO (PROHIBIDO)</div>
                <svg viewBox="-68 -48 136 96" className="w-44 h-28 mx-auto">
                  {/* Left Red SO */}
                  <polygon points="-50,0 -35,-9 -20,0 -20,18 -35,27 -50,18" fill="#b91c1c" stroke="#f87171" strokeWidth="1.6" />
                  {/* Middle Bridge Red EX */}
                  <polygon points="-16,0 -1,-9 14,0 14,18 -1,27 -16,18" fill="#dc2626" stroke="#fbbf24" strokeWidth="2" />
                  {/* Right Blue SO */}
                  <polygon points="18,0 33,-9 48,0 48,18 33,27 18,18" fill="#1d4ed8" stroke="#60a5fa" strokeWidth="1.6" />
                  {/* Forbidden target */}
                  <polygon points="-33,-28 -18,-37 -3,-28 -3,-10 -18,-1 -33,-10" fill="rgba(239,68,68,0.22)" stroke="#ef4444" strokeWidth="1.8" strokeDasharray="4 2.5" />
                  <path d="M -3 6 Q -10 -6 -15 -14" fill="none" stroke="#f87171" strokeWidth="2.4" strokeDasharray="4 3" strokeLinecap="round" />
                  <text x="-35" y="12" textAnchor="middle" fill="#fff" fontSize="9" fontWeight="900">SO</text>
                  <text x="-1" y="12" textAnchor="middle" fill="#fff" fontSize="9" fontWeight="900">EX</text>
                  <text x="33" y="12" textAnchor="middle" fill="#fff" fontSize="9" fontWeight="900">SO</text>
                  <text x="-18" y="-16" textAnchor="middle" fill="#f87171" fontSize="12" fontWeight="900">✕</text>
                </svg>
                <p className="text-[11px] text-slate-300">
                  La ficha del centro es un <strong>puente</strong>: si sale, despega el territorio en 2 islas.
                </p>
              </div>
            </div>
          )}

          {scene === 2 && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 animate-fade-in">
              <div className="rounded-2xl bg-slate-950/85 border border-sky-400/50 p-3 flex flex-col justify-between">
                <div>
                  <div className="text-[11px] font-black text-sky-300 uppercase mb-1">1. Alrededor (Deslizar)</div>
                  <p className="text-[11px] text-slate-200 leading-snug">
                    <strong>SO, EX y NI</strong> se deslizan a ras de suelo bordeando el territorio. Deben caber físicamente entre los hexágonos (<em>paso físico</em>).
                  </p>
                </div>
                <div className="mt-2.5 text-[10px] font-bold text-sky-200/90 bg-sky-950/60 border border-sky-500/30 rounded-lg px-2 py-1 text-center">
                  Borde libre · Respeta paso físico
                </div>
              </div>

              <div className="rounded-2xl bg-slate-950/85 border border-rose-400/50 p-3 flex flex-col justify-between">
                <div>
                  <div className="text-[11px] font-black text-rose-300 uppercase mb-1">2. Salto (Línea Recta)</div>
                  <p className="text-[11px] text-slate-200 leading-snug">
                    <strong>CZ y BS</strong> saltan por encima de otras fichas en línea recta y caen en casilla vacía. ¡Ignoran huecos estrechos!
                  </p>
                </div>
                <div className="mt-2.5 text-[10px] font-bold text-rose-200/90 bg-rose-950/60 border border-rose-500/30 rounded-lg px-2 py-1 text-center">
                  Atraviesa defensas por aire
                </div>
              </div>

              <div className="rounded-2xl bg-slate-950/85 border border-amber-400/55 p-3 flex flex-col justify-between">
                <div>
                  <div className="text-[11px] font-black text-amber-300 uppercase mb-1">3. Escalada (Por Encima)</div>
                  <p className="text-[11px] text-slate-200 leading-snug">
                    <strong>GI</strong> (y <strong>HE</strong> copiándolo) trepa encima de cualquier pila, <strong>inmoviliza</strong> a la ficha inferior y camina por las alturas.
                  </p>
                </div>
                <div className="mt-2.5 text-[10px] font-bold text-amber-200/90 bg-amber-950/60 border border-amber-500/30 rounded-lg px-2 py-1 text-center">
                  Control vertical · Bloquea piezas
                </div>
              </div>
            </div>
          )}

          {scene === 3 && (
            <div className="flex flex-col gap-3 animate-fade-in">
              {/* 7 Interactive Emblem Selector Buttons */}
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

              {/* Active Warrior Spotlight Card */}
              <div className="grid grid-cols-[105px_1fr] sm:grid-cols-[148px_1fr] gap-3 sm:gap-4 items-center rounded-2xl bg-slate-950/90 border border-amber-500/45 p-3 sm:p-3.5">
                <div className="w-full h-36 sm:h-48 rounded-xl overflow-hidden border border-amber-500/50 bg-black">
                  <img
                    src={currentWarrior.img}
                    alt={currentWarrior.name}
                    className="w-full h-full object-cover object-top"
                  />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span className="text-sm sm:text-base font-black uppercase tracking-wide text-white">
                      {currentWarrior.name} ({currentWarrior.type})
                    </span>
                    <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-amber-400 text-slate-950">
                      {currentWarrior.qty} por Casa
                    </span>
                  </div>
                  <div className="text-[10px] sm:text-xs font-bold uppercase tracking-wider mb-1.5" style={{ color: currentWarrior.accent }}>
                    {currentWarrior.role}
                  </div>
                  <p className="text-[11px] sm:text-xs text-slate-200 leading-relaxed mb-2">
                    {currentWarrior.rule}
                  </p>
                  <div className="rounded-lg bg-amber-500/10 border-l-2 border-amber-400 px-2.5 py-1.5 text-[10.5px] sm:text-[11px] text-amber-100">
                    <strong>Truco del Oráculo:</strong> {currentWarrior.tip}
                  </div>
                </div>
              </div>
            </div>
          )}

          {scene === 4 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 animate-fade-in">
              <div className="rounded-2xl bg-slate-950/85 border border-rose-500/50 p-3.5">
                <div className="text-[10px] font-black uppercase tracking-wider text-rose-400 mb-2">
                  Asedio y Clímax Fatality
                </div>
                <div className="space-y-2 text-[11px] sm:text-xs text-slate-200">
                  <div className="flex items-start gap-2">
                    <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 font-black text-[10px]">4/6</span>
                    <span>El Soberano despierta en alerta con aura de peligro.</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <span className="px-1.5 py-0.5 rounded bg-orange-500/25 text-orange-300 font-black text-[10px]">5/6</span>
                    <span>¡Solo queda 1 salida libre! Si no escapa, puede caer.</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <span className="px-1.5 py-0.5 rounded bg-rose-600 text-white font-black text-[10px]">6/6</span>
                    <span><strong>¡FATALITY!</strong> El atacante ejecuta al Soberano y elimina su Casa.</span>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl bg-slate-950/85 border border-slate-600/60 p-3.5 flex flex-col justify-between">
                <div>
                  <div className="text-[10px] font-black uppercase tracking-wider text-slate-300 mb-1.5">
                    Ruinas Permanentes (3–4 Casas)
                  </div>
                  <p className="text-[11px] sm:text-xs text-slate-300 leading-relaxed">
                    Las fichas de una Casa caída se petrifican en <strong>Ruinas grises</strong>. Tus piezas vivas pueden <strong>rodearlas, saltarlas, escalarlas o abandonarlas</strong> (sin dividir el territorio), y también cuentan para encerrar a otros Soberanos.
                  </p>
                </div>
                {onOpenPdfManual && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose(dontShowAgain);
                      onOpenPdfManual();
                    }}
                    className="mt-3 w-full py-2 px-3 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/50 text-amber-200 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <span>📖</span>
                    <span>Ver / Descargar Manual Completo (PDF)</span>
                  </button>
                )}
              </div>
            </div>
          )}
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
                onClick={() => setScene((s) => Math.min(SCENE_TITLES.length - 1, s + 1))}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 text-xs font-black uppercase tracking-wider shadow-lg transition-all cursor-pointer"
              >
                Siguiente →
              </button>
            ) : (
              <button
                type="button"
                onClick={handleFinish}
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
