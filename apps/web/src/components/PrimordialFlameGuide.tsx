import React, { useMemo } from 'react';
import { GameState, House, Piece, PieceType, coordToKey, getNeighbors, keyToCoord } from '@lcch/engine';

export interface PrimordialFlameGuideProps {
  gameState: GameState;
  currentHouse: House;
  selectedPiece: Piece | null;
  selectedPieceMoveCount: number;
  canPass: boolean;
  isBotTurn: boolean;
  isExpanded: boolean;
  onToggleExpand: () => void;
  onDisableGuide: () => void;
  onOpenManual: () => void;
}

type FlameMood = 'gold' | 'danger' | 'cyan' | 'crimson' | 'amber' | 'violet';

interface GuideMessage {
  title: string;
  body: string;
  mood: FlameMood;
}

const PIECE_HINTS: Record<PieceType, { title: string; move: string; mood: FlameMood }> = {
  SO: {
    title: 'Soberano (SO)',
    move: 'Se desliza 1 paso libre. Si sus 6 lados se llenan, tu Casa cae.',
    mood: 'gold',
  },
  EX: {
    title: 'Explorador (EX)',
    move: 'Se desliza cualquier distancia por el borde libre del territorio.',
    mood: 'cyan',
  },
  CZ: {
    title: 'Cazador (CZ)',
    move: 'Línea recta hasta 4 pasos; salta 1 pila de altura 1 (altura 2+ lo frena).',
    mood: 'cyan',
  },
  BS: {
    title: 'Bestia (BS)',
    move: 'Salta en línea recta sobre cualquier fila continua al 1.er hueco vacío.',
    mood: 'crimson',
  },
  GI: {
    title: 'Gigante (GI)',
    move: 'Avanza 1 paso o trepa encima de cualquier pila, inmovilizando la de abajo.',
    mood: 'amber',
  },
  HE: {
    title: 'Hechicero (HE)',
    move: 'En el suelo copia el movimiento de una ficha adyacente (nunca al NI).',
    mood: 'violet',
  },
  NI: {
    title: 'Nigromante (NI)',
    move: 'Desliza 1 paso, intercambia con adyacente (paso físico) o destierra enemiga sola.',
    mood: 'violet',
  },
};

const MOOD_PALETTES: Record<
  FlameMood,
  { outer: string; mid: string; core: string; glow: string; border: string; titleColor: string }
> = {
  gold: {
    outer: '#ea580c',
    mid: '#f59e0b',
    core: '#fef08a',
    glow: 'rgba(245, 158, 11, 0.55)',
    border: 'border-amber-500/50',
    titleColor: 'text-amber-300',
  },
  danger: {
    outer: '#dc2626',
    mid: '#ef4444',
    core: '#fef08a',
    glow: 'rgba(239, 68, 68, 0.72)',
    border: 'border-rose-500/70',
    titleColor: 'text-rose-300',
  },
  cyan: {
    outer: '#0284c7',
    mid: '#38bdf8',
    core: '#e0f2fe',
    glow: 'rgba(56, 189, 248, 0.55)',
    border: 'border-sky-400/50',
    titleColor: 'text-sky-300',
  },
  crimson: {
    outer: '#b91c1c',
    mid: '#f97316',
    core: '#fef08a',
    glow: 'rgba(239, 68, 68, 0.6)',
    border: 'border-orange-500/55',
    titleColor: 'text-orange-300',
  },
  amber: {
    outer: '#b45309',
    mid: '#fbbf24',
    core: '#fffbeb',
    glow: 'rgba(251, 191, 36, 0.58)',
    border: 'border-amber-400/55',
    titleColor: 'text-amber-200',
  },
  violet: {
    outer: '#7e22ce',
    mid: '#a855f7',
    core: '#f3e8ff',
    glow: 'rgba(168, 85, 247, 0.58)',
    border: 'border-purple-400/55',
    titleColor: 'text-purple-300',
  },
};

function computeGuideMessage(
  gameState: GameState,
  currentHouse: House,
  selectedPiece: Piece | null,
  selectedPieceMoveCount: number,
  canPass: boolean,
  isBotTurn: boolean
): GuideMessage {
  if (gameState.status !== 'playing') {
    return {
      title: 'La Guerra ha Terminado',
      body: 'Puedes iniciar una nueva batalla o revisar el campo de ruinas.',
      mood: 'gold',
    };
  }

  if (isBotTurn) {
    return {
      title: 'Turno del Bot',
      body: 'Observa su jugada y prepara tu contraataque.',
      mood: 'gold',
    };
  }

  const setupCount = gameState.setupCount[currentHouse] ?? 0;
  const hasSovereignOnBoard = Object.values(gameState.pieces).some(
    (p) => p.house === currentHouse && p.type === 'SO' && p.location === 'board'
  );

  // 1. Selected piece contextual guidance (hand or board)
  if (selectedPiece) {
    const info = PIECE_HINTS[selectedPiece.type];

    if (selectedPiece.location === 'hand') {
      if (selectedPiece.type === 'SO') {
        return {
          title: 'Desplegar Soberano (SO)',
          body: 'Toca un hexágono verde. Nunca puede quedar pegado a otro Soberano.',
          mood: 'gold',
        };
      }
      if (selectedPieceMoveCount === 0) {
        return {
          title: 'Sin casillas de despliegue',
          body: 'Tus fichas nuevas deben tocar tu color sin tocar fichas enemigas.',
          mood: 'danger',
        };
      }
      return {
        title: `${info.title} · Despliegue`,
        body: `${info.move} Toca un hexágono verde.`,
        mood: info.mood,
      };
    }

    // Selected piece on board
    if (selectedPieceMoveCount === 0) {
      // Check if trapped under a stack (e.g. Gigante on top)
      if (selectedPiece.cellKey) {
        const stack = gameState.board[selectedPiece.cellKey] ?? [];
        const topId = stack[stack.length - 1];
        if (topId && topId !== selectedPiece.id) {
          return {
            title: 'Ficha Inmovilizada',
            body: 'Hay un Gigante encima; no podrá moverse hasta que baje.',
            mood: 'danger',
          };
        }
      }
      return {
        title: 'Ficha Puente (Bloqueada)',
        body: 'Moverla partiría el territorio en dos islas separadas.',
        mood: 'danger',
      };
    }

    return {
      title: info.title,
      body: info.move,
      mood: info.mood,
    };
  }

  // 2. Must pass
  if (canPass) {
    return {
      title: 'Sin jugadas legales',
      body: 'Todas tus piezas están bloqueadas. Toca «Pasar Turno».',
      mood: 'danger',
    };
  }

  // 3. Setup / Apertura phase
  if (gameState.phase === 'setup') {
    const stepNum = Math.min(3, setupCount + 1);
    if (setupCount === 2 && !hasSovereignOnBoard) {
      return {
        title: 'Apertura (3/3) · Soberano',
        body: '¡Turno obligatorio! Coloca a tu Soberano (SO) lejos de otros Soberanos.',
        mood: 'danger',
      };
    }
    return {
      title: `Apertura (${stepNum}/3)`,
      body: hasSovereignOnBoard
        ? 'Elige una ficha abajo y colócala tocando tu color.'
        : 'Coloca 3 fichas para iniciar. Tu Soberano (SO) debe entrar dentro de estas 3.',
      mood: 'gold',
    };
  }

  // 4. Live Siege Alert (4/6 or 5/6)
  let ownSiege = 0;
  let maxEnemySiege = 0;
  for (const p of Object.values(gameState.pieces)) {
    if (p.type === 'SO' && p.location === 'board' && p.cellKey && gameState.aliveHouses.includes(p.house)) {
      const neighbors = getNeighbors(keyToCoord(p.cellKey));
      let occ = 0;
      for (const nb of neighbors) {
        const st = gameState.board[coordToKey(nb)];
        if (st && st.length > 0) occ++;
      }
      if (p.house === currentHouse) ownSiege = Math.max(ownSiege, occ);
      else maxEnemySiege = Math.max(maxEnemySiege, occ);
    }
  }

  if (ownSiege >= 5) {
    return {
      title: '¡Peligro Crítico 5/6!',
      body: 'Tu Soberano está a 1 ficha de caer. ¡Escapa o despeja un lado ahora!',
      mood: 'danger',
    };
  }
  if (maxEnemySiege >= 5) {
    return {
      title: '¡Fatality al Alcance (5/6)!',
      body: 'Rodea la última casilla libre del Soberano rival para eliminarlo.',
      mood: 'danger',
    };
  }
  if (ownSiege === 4) {
    return {
      title: 'Asedio 4/6',
      body: 'Tu Soberano está siendo rodeado. Protege sus salidas libres.',
      mood: 'amber',
    };
  }

  // 5. Default active play whisper
  return {
    title: 'Tu Turno',
    body: 'Toca una ficha de tu mano para desplegar, o una tuya en el tablero para moverla.',
    mood: 'gold',
  };
}

export const PrimordialFlameGuide: React.FC<PrimordialFlameGuideProps> = ({
  gameState,
  currentHouse,
  selectedPiece,
  selectedPieceMoveCount,
  canPass,
  isBotTurn,
  isExpanded,
  onToggleExpand,
  onDisableGuide,
  onOpenManual,
}) => {
  const msg = useMemo(
    () =>
      computeGuideMessage(
        gameState,
        currentHouse,
        selectedPiece,
        selectedPieceMoveCount,
        canPass,
        isBotTurn
      ),
    [gameState, currentHouse, selectedPiece, selectedPieceMoveCount, canPass, isBotTurn]
  );

  const pal = MOOD_PALETTES[msg.mood];
  const isAlert = msg.mood === 'danger';

  return (
    <div className="pointer-events-none fixed top-[116px] left-3 sm:top-[116px] sm:left-5 z-20 flex items-start gap-2 max-w-[265px] sm:max-w-[330px]">
      {/* Animated Ethereal Primordial Flame Avatar (Tap to collapse/expand) */}
      <button
        type="button"
        onClick={onToggleExpand}
        title={isExpanded ? 'Ocultar susurro de la Llama Guía' : 'Activar Llama Guía'}
        aria-label={isExpanded ? 'Ocultar Llama Guía' : 'Mostrar Llama Guía'}
        className="pointer-events-auto relative shrink-0 w-11 h-11 sm:w-12 sm:h-12 rounded-full flex items-center justify-center cursor-pointer transition-transform active:scale-90 focus:outline-none group"
        style={{
          background: 'radial-gradient(circle at 50% 60%, rgba(15, 23, 42, 0.92), rgba(2, 6, 23, 0.85))',
          boxShadow: `0 0 ${isAlert ? '22px' : '15px'} ${pal.glow}, inset 0 0 10px ${pal.glow}`,
          border: `1.5px solid ${pal.mid}`,
        }}
      >
        <svg
          viewBox="0 0 64 64"
          className={`w-9 h-9 sm:w-10 sm:h-10 overflow-visible ${isAlert ? 'flame-spirit-alert' : 'flame-spirit-float'}`}
        >
          <defs>
            <radialGradient id="flameCoreGrad" cx="50%" cy="62%" r="52%">
              <stop offset="0%" stopColor={pal.core} />
              <stop offset="52%" stopColor={pal.mid} />
              <stop offset="100%" stopColor={pal.outer} stopOpacity="0.92" />
            </radialGradient>
          </defs>

          {/* Rising ethereal sparks */}
          <circle cx="20" cy="18" r="1.8" fill={pal.core} className="flame-spark-1" />
          <circle cx="46" cy="15" r="1.5" fill={pal.mid} className="flame-spark-2" />
          <circle cx="33" cy="9" r="1.4" fill={pal.core} className="flame-spark-3" />

          {/* Left secondary tongue */}
          <path
            d="M27 52 C14 46, 12 31, 22 20 C19 29, 23 35, 29 39 Z"
            fill={pal.outer}
            opacity="0.88"
            className="flame-tongue-l"
          />
          {/* Right sweeping tongue (echoes Savage Gods V flame!) */}
          <path
            d="M36 52 C50 47, 54 30, 44 14 C46 25, 41 33, 35 38 Z"
            fill={pal.outer}
            opacity="0.9"
            className="flame-tongue-r"
          />

          {/* Main ethereal flame body */}
          <path
            d="M32 55 C19 54, 17 39, 24 27 C27 21, 31 15, 36 8 C37 16, 43 22, 45 31 C48 43, 43 54, 32 55 Z"
            fill="url(#flameCoreGrad)"
            className="flame-body-flicker"
          />

          {/* Expressive glowing spirit eyes */}
          <g className="flame-eyes-blink">
            {isAlert ? (
              <>
                <path d="M24 37 L29 39 L25 41 Z" fill="#090d16" />
                <path d="M40 37 L35 39 L39 41 Z" fill="#090d16" />
                <circle cx="26.5" cy="39" r="1.1" fill="#ffffff" />
                <circle cx="37.5" cy="39" r="1.1" fill="#ffffff" />
              </>
            ) : (
              <>
                <ellipse cx="26.5" cy="39" rx="2.3" ry="2.8" fill="#090d16" />
                <ellipse cx="37.5" cy="39" rx="2.3" ry="2.8" fill="#090d16" />
                <circle cx="27.2" cy="38.2" r="0.95" fill="#ffffff" />
                <circle cx="38.2" cy="38.2" r="0.95" fill="#ffffff" />
              </>
            )}
          </g>
        </svg>

        {/* Tiny alert indicator dot when collapsed */}
        {!isExpanded && (
          <span
            className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border border-slate-950 animate-pulse"
            style={{ backgroundColor: pal.mid }}
          />
        )}
      </button>

      {/* Ethereal Dark-Gold Contextual Whisper Bubble */}
      {isExpanded && (
        <div
          className={`pointer-events-auto relative rounded-2xl rounded-tl-sm bg-slate-950/92 backdrop-blur-md border ${pal.border} px-3 py-2 shadow-[0_8px_28px_rgba(0,0,0,0.72)] animate-fade-in`}
        >
          <div className="flex items-center justify-between gap-2 mb-0.5">
            <span className={`text-[10px] sm:text-[11px] font-black uppercase tracking-wider ${pal.titleColor}`}>
              {msg.title}
            </span>
            <button
              type="button"
              onClick={onToggleExpand}
              title="Minimizar susurro"
              className="text-[11px] leading-none text-slate-400 hover:text-white px-1 cursor-pointer shrink-0"
            >
              —
            </button>
          </div>
          <p className="text-[11px] sm:text-xs leading-snug text-slate-200 font-medium">
            {msg.body}
          </p>
          <div className="mt-1.5 pt-1.5 border-t border-white/10 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={onOpenManual}
              title="Abrir Manual Oficial"
              className="text-[10px] font-bold text-amber-300 hover:text-amber-200 flex items-center gap-1 cursor-pointer"
            >
              <span>📖</span>
              <span>Manual</span>
            </button>
            <button
              type="button"
              onClick={onDisableGuide}
              title="Desactivar Llama Guía (puedes volver a activarla arriba con 🔥 Guía)"
              className="text-[10px] font-bold text-slate-300 hover:text-rose-300 bg-slate-900/90 hover:bg-rose-950/60 border border-slate-700/80 hover:border-rose-500/50 px-2 py-0.5 rounded-md transition-colors cursor-pointer"
            >
              Desactivar
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
