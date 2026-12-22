import React, { useState } from 'react';
import { House } from '@lcch/engine';
import { MatchTacticalSummary, buildWhatsAppShareText } from '../utils/playerProgress';

export interface FinalVictoryOverlayProps {
  winner: House;
  onPlayAgain: () => void;
  onBackToMenu: () => void;
  summary?: MatchTacticalSummary | null;
  unlockedFatalitiesCount?: number;
  onOpenGrimoire?: () => void;
}

const VICTORY_ASSETS: Record<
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
    image: '/assets/victory_red.webp?v=chroma1',
    label: 'Casa Roja — El Herrero Forjador',
    glow: 'radial-gradient(circle at 50% 45%, rgba(249, 115, 22, 0.38) 0%, rgba(185, 28, 28, 0.18) 45%, rgba(0, 0, 0, 0) 75%)',
    btnGradient: 'from-amber-500 via-orange-600 to-red-700 hover:from-amber-400 hover:to-red-600',
    borderAccent: 'border-orange-500/60',
  },
  blue: {
    image: '/assets/victory_blue.webp?v=chroma1',
    label: 'Casa Azul — El Señor del Mar',
    glow: 'radial-gradient(circle at 50% 45%, rgba(56, 189, 248, 0.38) 0%, rgba(29, 78, 216, 0.18) 45%, rgba(0, 0, 0, 0) 75%)',
    btnGradient: 'from-cyan-500 via-blue-600 to-indigo-700 hover:from-cyan-400 hover:to-indigo-600',
    borderAccent: 'border-cyan-400/60',
  },
  green: {
    image: '/assets/victory_green.webp?v=chroma1',
    label: 'Casa Verde — La Emperatriz Druida',
    glow: 'radial-gradient(circle at 50% 45%, rgba(34, 197, 94, 0.35) 0%, rgba(21, 128, 61, 0.18) 45%, rgba(0, 0, 0, 0) 75%)',
    btnGradient: 'from-emerald-500 via-green-600 to-teal-800 hover:from-emerald-400 hover:to-teal-700',
    borderAccent: 'border-emerald-400/60',
  },
  amber: {
    image: '/assets/victory_amber.webp?v=chroma1',
    label: 'Casa Ámbar — El Coloso de Piedra',
    glow: 'radial-gradient(circle at 50% 45%, rgba(251, 191, 36, 0.4) 0%, rgba(180, 83, 9, 0.2) 45%, rgba(0, 0, 0, 0) 75%)',
    btnGradient: 'from-yellow-500 via-amber-600 to-orange-700 hover:from-yellow-400 hover:to-orange-600',
    borderAccent: 'border-amber-400/60',
  },
};

export const FinalVictoryOverlay: React.FC<FinalVictoryOverlayProps> = ({
  winner,
  onPlayAgain,
  onBackToMenu,
  summary,
  unlockedFatalitiesCount = 0,
  onOpenGrimoire,
}) => {
  const [inspectingBoard, setInspectingBoard] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);
  const cfg = VICTORY_ASSETS[winner];

  const handleShareVictory = () => {
    const text = buildWhatsAppShareText({
      didWin: true,
      house: winner,
      turns: summary?.turns ?? 20,
      title: summary?.tacticalTitle.name ?? 'Soberano Invicto',
      unlockedCount: unlockedFatalitiesCount,
    });
    try {
      navigator.clipboard?.writeText(text);
    } catch {}
    setCopiedShare(true);
    window.setTimeout(() => setCopiedShare(false), 2400);
  };

  if (inspectingBoard) {
    return (
      <div className="fixed top-4 left-1/2 -translate-x-1/2 z-40 flex items-center gap-2 pointer-events-auto animate-fade-in">
        <button
          onClick={() => setInspectingBoard(false)}
          className={`px-4 py-2 rounded-xl bg-slate-950/90 hover:bg-slate-900 border ${cfg.borderAccent} text-amber-300 font-bold text-xs shadow-2xl flex items-center gap-2 transition-transform active:scale-95`}
        >
          <span>🏆</span>
          <span>Mostrar Victoria Aplastante</span>
        </button>
        <button
          onClick={onPlayAgain}
          className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs shadow-xl transition-transform active:scale-95"
        >
          ⚔️ Jugar de Nuevo
        </button>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-40 flex flex-col items-center justify-center p-3 sm:p-6 bg-black/68 backdrop-blur-[2px] animate-fade-in select-none">
      {/* Inline keyframe animations for triumphant slam-in + subtle heroic float */}
      <style>{`
        @keyframes victorySlamIn {
          0% {
            opacity: 0;
            transform: scale(0.72) translateY(24px);
            filter: brightness(1.8);
          }
          65% {
            opacity: 1;
            transform: scale(1.03) translateY(-4px);
            filter: brightness(1.1);
          }
          100% {
            opacity: 1;
            transform: scale(1) translateY(0);
            filter: brightness(1);
          }
        }
        @keyframes victoryHeroFloat {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-6px); }
        }
        .victory-slam-enter {
          animation: victorySlamIn 0.65s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        .victory-hero-float {
          animation: victoryHeroFloat 4.2s ease-in-out 0.65s infinite;
        }
      `}</style>

      {/* Ambient Elemental Glow behind the Champion */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{ background: cfg.glow }}
      />

      {/* Champion & VICTORIA APLASTANTE Artwork */}
      <div className="relative z-10 flex flex-col items-center justify-center max-w-full victory-slam-enter">
        <div className="victory-hero-float flex items-center justify-center">
          <img
            src={cfg.image}
            alt={`Victoria Aplastante — ${cfg.label}`}
            className="max-h-[52vh] sm:max-h-[58vh] max-w-[90vw] sm:max-w-[480px] w-auto h-auto object-contain drop-shadow-[0_14px_38px_rgba(0,0,0,0.95)]"
            draggable={false}
          />
        </div>

        {/* Tactical Summary Strip (Peak-End Rule + Mastery XP + Fatality Discovery) */}
        {summary && (
          <div className="mt-2.5 max-w-md w-full rounded-2xl bg-slate-950/90 border border-amber-500/45 px-3.5 py-2.5 shadow-2xl text-center space-y-1">
            <div className="flex items-center justify-center gap-2 flex-wrap">
              <span className="px-2.5 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/50 text-amber-200 text-[11px] font-black uppercase">
                {summary.tacticalTitle.icon} {summary.tacticalTitle.name}
              </span>
              <span className="px-2 py-0.5 rounded-full bg-emerald-950/90 border border-emerald-500/50 text-emerald-300 text-[10px] font-black">
                +{summary.xpGained} XP Maestría
              </span>
            </div>
            <p className="text-[11px] text-slate-300">
              {summary.tacticalTitle.reason} · {summary.turns} jugadas · {summary.ruinsCount} Ruinas
            </p>
            {summary.newlyUnlockedFatality && (
              <div className="text-[11px] font-black text-amber-300 animate-pulse">
                ✨ ¡Nueva Fatality revelada en tu Grimorio: {summary.newlyUnlockedFatality.warriorName} vs{' '}
                {summary.newlyUnlockedFatality.victimHouseName}!
              </div>
            )}
          </div>
        )}

        {/* Action Buttons Below the Sculpted Banner */}
        <div className="mt-3 sm:mt-4 flex flex-wrap items-center justify-center gap-2 sm:gap-2.5 px-2">
          <button
            onClick={onPlayAgain}
            className={`px-5 sm:px-6 py-2.5 rounded-xl bg-gradient-to-r ${cfg.btnGradient} text-white font-black text-xs sm:text-sm uppercase tracking-wider shadow-[0_8px_28px_rgba(0,0,0,0.7)] border border-white/20 transition-all hover:scale-105 active:scale-95`}
          >
            🔥 Revancha en 1 clic
          </button>

          <button
            onClick={handleShareVictory}
            className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs uppercase tracking-wider shadow-xl transition-all active:scale-95"
          >
            {copiedShare ? '✅ ¡Copiado!' : '📲 Compartir'}
          </button>

          {onOpenGrimoire && (
            <button
              onClick={onOpenGrimoire}
              className="px-3.5 py-2.5 rounded-xl bg-amber-950/90 hover:bg-amber-900 border border-amber-400/50 text-amber-200 font-bold text-xs shadow-xl transition-all active:scale-95"
            >
              🏆 Grimorio ({unlockedFatalitiesCount}/24)
            </button>
          )}

          <button
            onClick={onBackToMenu}
            className="px-3.5 py-2.5 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-600/80 text-slate-200 hover:text-white font-bold text-xs uppercase tracking-wider shadow-xl transition-all active:scale-95"
          >
            🏠 Menú
          </button>

          <button
            onClick={() => setInspectingBoard(true)}
            className="px-3 py-2.5 rounded-xl bg-black/70 hover:bg-slate-900/90 border border-slate-700/80 text-slate-300 hover:text-white font-semibold text-xs shadow-lg transition-all active:scale-95"
            title="Ocultar aviso para revisar el tablero final"
          >
            👁️ Tablero
          </button>
        </div>
      </div>
    </div>
  );
};
