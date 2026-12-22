import React, { useState } from 'react';
import { House } from '@lcch/engine';
import { MatchTacticalSummary } from '../utils/playerProgress';

export interface DefeatOverlayProps {
  defeatedHouse: House;
  isMatchFinished: boolean;
  onContinueWatching: () => void;
  onStartNewGame: () => void;
  summary?: MatchTacticalSummary | null;
}

const DEFEAT_ASSETS: Record<
  House,
  {
    image: string;
    label: string;
    glow: string;
    btnGradient: string;
    borderAccent: string;
  }
> = {
  red: {
    image: '/assets/defeat_red.webp?v=chroma1',
    label: 'Casa Roja — El Herrero Forjador',
    glow: 'radial-gradient(circle at 50% 45%, rgba(185, 28, 28, 0.34) 0%, rgba(127, 29, 29, 0.18) 45%, rgba(0, 0, 0, 0) 75%)',
    btnGradient: 'from-amber-600 via-orange-700 to-red-800 hover:from-amber-500 hover:to-red-700',
    borderAccent: 'border-red-500/60',
  },
  blue: {
    image: '/assets/defeat_blue.webp?v=chroma1',
    label: 'Casa Azul — El Señor del Mar',
    glow: 'radial-gradient(circle at 50% 45%, rgba(29, 78, 216, 0.34) 0%, rgba(15, 23, 42, 0.24) 45%, rgba(0, 0, 0, 0) 75%)',
    btnGradient: 'from-cyan-600 via-blue-700 to-indigo-800 hover:from-cyan-500 hover:to-indigo-700',
    borderAccent: 'border-cyan-500/60',
  },
  green: {
    image: '/assets/defeat_green.webp?v=chroma1',
    label: 'Casa Verde — La Emperatriz Druida',
    glow: 'radial-gradient(circle at 50% 45%, rgba(21, 128, 61, 0.32) 0%, rgba(20, 83, 45, 0.2) 45%, rgba(0, 0, 0, 0) 75%)',
    btnGradient: 'from-emerald-600 via-green-700 to-teal-800 hover:from-emerald-500 hover:to-teal-700',
    borderAccent: 'border-emerald-500/60',
  },
  amber: {
    image: '/assets/defeat_amber.webp?v=chroma1',
    label: 'Casa Ámbar — El Coloso de Piedra',
    glow: 'radial-gradient(circle at 50% 45%, rgba(180, 83, 9, 0.34) 0%, rgba(120, 53, 15, 0.2) 45%, rgba(0, 0, 0, 0) 75%)',
    btnGradient: 'from-yellow-600 via-amber-700 to-orange-800 hover:from-yellow-500 hover:to-orange-700',
    borderAccent: 'border-amber-500/60',
  },
};

export const DefeatOverlay: React.FC<DefeatOverlayProps> = ({
  defeatedHouse,
  isMatchFinished,
  onContinueWatching,
  onStartNewGame,
  summary,
}) => {
  const [inspectingFinishedBoard, setInspectingFinishedBoard] = useState(false);
  const cfg = DEFEAT_ASSETS[defeatedHouse];

  const handleContinueClick = () => {
    if (isMatchFinished) {
      setInspectingFinishedBoard(true);
    } else {
      onContinueWatching();
    }
  };

  if (inspectingFinishedBoard) {
    return (
      <div className="fixed top-4 left-1/2 -translate-x-1/2 z-40 flex items-center gap-2 pointer-events-auto animate-fade-in">
        <button
          onClick={() => setInspectingFinishedBoard(false)}
          className={`px-4 py-2 rounded-xl bg-slate-950/90 hover:bg-slate-900 border ${cfg.borderAccent} text-slate-200 font-bold text-xs shadow-2xl flex items-center gap-2 transition-transform active:scale-95`}
        >
          <span>💀</span>
          <span>Mostrar Derrota Monumental</span>
        </button>
        <button
          onClick={onStartNewGame}
          className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs shadow-xl transition-transform active:scale-95"
        >
          ⚔️ Comenzar nueva partida
        </button>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-40 flex flex-col items-center justify-center p-3 sm:p-6 bg-black/72 backdrop-blur-[2px] animate-fade-in select-none">
      {/* Inline keyframe animations matching FinalVictoryOverlay's dramatic slam-in + subtle heavy float */}
      <style>{`
        @keyframes defeatSlamIn {
          0% {
            opacity: 0;
            transform: scale(0.76) translateY(-20px);
            filter: brightness(0.6) contrast(1.25);
          }
          65% {
            opacity: 1;
            transform: scale(1.02) translateY(3px);
            filter: brightness(1.05);
          }
          100% {
            opacity: 1;
            transform: scale(1) translateY(0);
            filter: brightness(1);
          }
        }
        @keyframes defeatHeroFloat {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(5px); }
        }
        .defeat-slam-enter {
          animation: defeatSlamIn 0.65s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        .defeat-hero-float {
          animation: defeatHeroFloat 4.6s ease-in-out 0.65s infinite;
        }
      `}</style>

      {/* Ambient Elemental Glow behind the Fallen Sovereign */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{ background: cfg.glow }}
      />

      {/* Fallen Sovereign & DERROTA MONUMENTAL Artwork */}
      <div className="relative z-10 flex flex-col items-center justify-center max-w-full defeat-slam-enter">
        <div className="defeat-hero-float flex items-center justify-center">
          <img
            src={cfg.image}
            alt={`Derrota Monumental — ${cfg.label}`}
            className="max-h-[52vh] sm:max-h-[58vh] max-w-[90vw] sm:max-w-[480px] w-auto h-auto object-contain drop-shadow-[0_14px_38px_rgba(0,0,0,0.95)]"
            draggable={false}
          />
        </div>

        {/* Near-Miss & Tactical Summary Strip */}
        {summary && (
          <div className="mt-2.5 max-w-md w-full rounded-2xl bg-slate-950/90 border border-red-500/45 px-3.5 py-2.5 shadow-2xl text-center space-y-1">
            <div className="flex items-center justify-center gap-2 flex-wrap">
              <span className="px-2.5 py-0.5 rounded-full bg-red-950/90 border border-red-400/50 text-red-200 text-[11px] font-black uppercase">
                {summary.tacticalTitle.icon} {summary.tacticalTitle.name}
              </span>
              <span className="px-2 py-0.5 rounded-full bg-slate-900 border border-amber-500/40 text-amber-300 text-[10px] font-black">
                +{summary.xpGained} XP Maestría
              </span>
            </div>
            {summary.bestEnemySiege >= 4 ? (
              <p className="text-[11.5px] font-bold text-amber-200">
                🔥 ¡Estuviste a solo {6 - summary.bestEnemySiege}{' '}
                {6 - summary.bestEnemySiege === 1 ? 'lado' : 'lados'} ({summary.bestEnemySiege}/6) de derribar a un Soberano rival!
              </p>
            ) : (
              <p className="text-[11px] text-slate-300">
                {summary.turns} jugadas · Tus piezas ahora permanecen como Ruinas en el Territorio.
              </p>
            )}
          </div>
        )}

        {/* Two Action Buttons Directly Below the Sculpted Banner */}
        <div className="mt-3 sm:mt-4 flex flex-wrap items-center justify-center gap-2.5 px-2">
          <button
            onClick={handleContinueClick}
            className="px-5 py-2.5 rounded-xl bg-slate-900/92 hover:bg-slate-800 border border-slate-500/80 text-slate-100 hover:text-white font-bold text-xs sm:text-sm uppercase tracking-wider shadow-[0_8px_24px_rgba(0,0,0,0.65)] transition-all hover:scale-105 active:scale-95"
          >
            👁️ Seguir mirando
          </button>

          <button
            onClick={onStartNewGame}
            className={`px-6 py-2.5 rounded-xl bg-gradient-to-r ${cfg.btnGradient} text-white font-black text-xs sm:text-sm uppercase tracking-wider shadow-[0_8px_28px_rgba(0,0,0,0.7)] border border-white/20 transition-all hover:scale-105 active:scale-95`}
          >
            🔥 Revancha en 1 clic
          </button>
        </div>
      </div>
    </div>
  );
};
