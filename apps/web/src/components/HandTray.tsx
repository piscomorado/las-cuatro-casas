import React from 'react';
import { House, Piece, PieceType } from '@lcch/engine';
import { PieceIcon } from './PieceIcon';

export interface HandTrayProps {
  house: House;
  pieces: Piece[];
  isActive: boolean;
  selectedPiece: Piece | null;
  onSelectPiece: (piece: Piece) => void;
  ownTurn: number;
  hasSovereignOnBoard: boolean;
  phase?: 'setup' | 'play';
  setupCount?: number;
  onUndo?: () => void;
  canUndo?: boolean;
  undoSecondsLeft?: number | null;
  onSkipUndo?: () => void;
}

const HOUSE_CONFIGS: Record<House, { name: string; border: string; bg: string; activeGlow: string }> = {
  red: { name: 'Casa Roja', border: 'border-red-600', bg: 'bg-red-950/40', activeGlow: 'ring-2 ring-red-500 shadow-red-900/50' },
  blue: { name: 'Casa Azul', border: 'border-blue-600', bg: 'bg-blue-950/40', activeGlow: 'ring-2 ring-blue-500 shadow-blue-900/50' },
  green: { name: 'Casa Verde', border: 'border-green-600', bg: 'bg-green-950/40', activeGlow: 'ring-2 ring-green-500 shadow-green-900/50' },
  amber: { name: 'Casa Ámbar', border: 'border-amber-600', bg: 'bg-amber-950/40', activeGlow: 'ring-2 ring-amber-500 shadow-amber-900/50' },
};

const PIECE_NAMES: Record<PieceType, string> = {
  SO: 'Soberano',
  EX: 'Explorador',
  CZ: 'Cazador / Espadachín',
  BS: 'Bestia Saltadora',
  GI: 'Gigante',
  HE: 'Hechicero',
  NI: 'Nigromante',
};

const CANONICAL_PIECE_ORDER: PieceType[] = ['SO', 'EX', 'CZ', 'BS', 'GI', 'HE', 'NI'];

export const HandTray: React.FC<HandTrayProps> = ({
  house,
  pieces,
  isActive,
  selectedPiece,
  onSelectPiece,
  ownTurn,
  hasSovereignOnBoard,
  phase = 'play',
  setupCount = 0,
  onUndo,
  canUndo = false,
  undoSecondsLeft = null,
  onSkipUndo,
}) => {
  const config = HOUSE_CONFIGS[house];

  const handPieces = pieces.filter((p) => p.house === house && p.location === 'hand');
  const grouped: Record<string, Piece[]> = {};
  for (const p of handPieces) {
    if (!grouped[p.type]) grouped[p.type] = [];
    grouped[p.type]!.push(p);
  }

  const sovereignInHand = grouped['SO'] && grouped['SO'].length > 0;
  // Option A Rule: In setup phase, Sovereign MUST be placed if 2 pieces placed and sovereign still in hand
  const isSetup = phase === 'setup';
  const sovereignMustBePlaced = sovereignInHand && (
    (isSetup && setupCount >= 2) ||
    (!isSetup && ownTurn >= 3)
  );

  return (
    <div
      className={`rounded-2xl border p-3 backdrop-blur-xl transition-all duration-300 shadow-2xl ${config.bg} ${config.border} ${
        isActive ? `${config.activeGlow} ring-2` : 'opacity-80'
      }`}
    >
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <span className="font-title font-bold text-sm tracking-wide text-white">{config.name}</span>
          {undoSecondsLeft ? (
            <span className="text-[10px] uppercase font-extrabold px-2 py-0.5 rounded-full bg-amber-500/30 text-amber-200 border border-amber-500/40 animate-pulse">
              Esperando ({undoSecondsLeft}s)
            </span>
          ) : isActive ? (
            <span className="text-[10px] uppercase font-extrabold px-2 py-0.5 rounded-full bg-white/20 text-white animate-pulse">
              Turno Activo
            </span>
          ) : null}
        </div>
        <div className="flex items-center gap-2 sm:gap-3">
          <span className="text-xs text-slate-300 font-medium">
            {isSetup
              ? setupCount >= 3
                ? 'Apertura (3/3)'
                : `Apertura (${setupCount + 1}/3)`
              : `${handPieces.length} en reserva`}
          </span>
          {onUndo && (
            <div className="flex items-center gap-1.5">
              <button
                onClick={onUndo}
                disabled={!canUndo}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-semibold transition-all ${
                  canUndo
                    ? 'bg-amber-500/20 border-amber-500/80 text-amber-200 hover:bg-amber-500/30 hover:border-amber-400 active:scale-95 shadow-md shadow-amber-950/40 cursor-pointer animate-pulse'
                    : 'bg-slate-900/40 border-slate-800/40 text-slate-600 cursor-not-allowed opacity-40'
                }`}
                title={canUndo ? `Regresar jugada (${undoSecondsLeft ?? 5}s restantes)` : 'No hay jugadas anteriores para regresar'}
              >
                <span className="text-sm font-bold leading-none">↩</span>
                <span className="text-[11px] tracking-wide">
                  Regresar {undoSecondsLeft ? `(${undoSecondsLeft}s)` : ''}
                </span>
              </button>
              {canUndo && onSkipUndo && (
                <button
                  onClick={onSkipUndo}
                  className="px-2 py-1 rounded-lg border border-slate-700/80 bg-slate-800/70 text-slate-300 hover:text-white hover:bg-slate-700 hover:border-slate-500 text-[11px] font-medium transition-all cursor-pointer"
                  title="Continuar inmediatamente sin esperar los 5 segundos"
                >
                  Seguir ⏭
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Clear contextual badge according to turn / phase */}
      {isActive && isSetup && (
        <div className="mb-2 text-xs font-semibold text-emerald-200 bg-emerald-950/80 border border-emerald-500/40 rounded-xl px-3 py-1.5 flex items-center gap-2">
          <span>{selectedPiece?.type === 'SO' ? '👑' : '🚀'}</span>
          <span>
            {selectedPiece?.type === 'SO'
              ? 'Regla de Apertura: ningún Soberano puede colocarse junto a otro Soberano.'
              : (
                <>
                  {setupCount === 0 && 'Coloca tu 1.ª ficha (Soberano u otra).'}
                  {setupCount === 1 && 'Coloca tu 2.ª ficha contigua a tus fichas.'}
                  {setupCount === 2 && !hasSovereignOnBoard && '¡Última ficha de apertura! Es obligatorio colocar al Soberano 👑'}
                  {setupCount === 2 && hasSovereignOnBoard && 'Coloca tu 3.ª y última ficha inicial.'}
                  {setupCount >= 3 && 'Apertura completada. Pasando al siguiente jugador...'}
                </>
              )}
          </span>
        </div>
      )}

      {isActive && !isSetup && sovereignMustBePlaced && (
        <div className="mb-2 text-xs font-semibold text-amber-200 bg-amber-950/80 border border-amber-500/50 rounded-xl px-3 py-1.5 flex items-center gap-2 animate-bounce">
          <span>👑</span>
          <span>4.º turno: ¡Es obligatorio colocar al Soberano!</span>
        </div>
      )}

      {/* Hand piece slots - Always display all 7 piece types so the tray never contracts or hides pieces */}
      <div className="flex flex-wrap gap-2 justify-center sm:justify-start items-center">
        {CANONICAL_PIECE_ORDER.map((type) => {
          const pieceList = grouped[type] ?? [];
          const count = pieceList.length;
          const piece = pieceList[0];
          const isSelected = selectedPiece?.location === 'hand' && selectedPiece?.type === type && selectedPiece?.house === house;
          const isExhausted = count === 0;
          // Only disabled if exhausted, or not active turn, or if 4th turn was reached without Sovereign and trying to pick non-SO
          const isDisabled = isExhausted || !isActive || (sovereignMustBePlaced && type !== 'SO');

          return (
            <button
              key={type}
              disabled={isDisabled}
              onClick={() => {
                if (piece) onSelectPiece(piece);
              }}
              className={`relative flex items-center gap-2 px-3 py-2 rounded-xl border text-left transition-all flex-shrink-0 min-w-[72px] sm:min-w-[80px] ${
                isSelected
                  ? 'bg-white text-slate-900 border-white font-bold shadow-lg scale-105'
                  : isExhausted
                  ? 'bg-slate-900/30 border-slate-800/40 text-slate-600 cursor-not-allowed opacity-35'
                  : isDisabled
                  ? 'bg-slate-900/60 border-slate-800 text-slate-500 cursor-not-allowed opacity-40'
                  : 'bg-slate-900/80 border-slate-700 text-slate-200 hover:border-slate-400 hover:bg-slate-800 active:scale-95 cursor-pointer shadow-sm'
              }`}
              title={`${PIECE_NAMES[type]} (${count} disponibles)`}
            >
              <PieceIcon type={type} size={22} white={!isSelected && !isExhausted} />
              <span className={`text-xs font-semibold ${isExhausted ? 'text-slate-600 line-through' : ''}`}>{type}</span>
              <span
                className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                  isSelected
                    ? 'bg-slate-900 text-white'
                    : isExhausted
                    ? 'bg-slate-900/60 text-slate-600'
                    : 'bg-slate-800 text-slate-300'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
