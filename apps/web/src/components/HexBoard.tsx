import React, { useRef, useState, useEffect } from 'react';
import { GameState, Action, CellKey, Piece, AxialCoord, getNeighbors, coordToKey, keyToCoord } from '@lcch/engine';
import { BoardHex } from './BoardHex';
import { hexToPixel, HEX_SIZE } from '../utils/hexMath';
import { ComicClashEvent } from './ComicClashOverlay';
import { CanvasClashVfxLayer, BoardCellPixel } from './CanvasClashVfxLayer';

export interface LastMoveInfo {
  action: Action;
  from?: { q: number; r: number } | null;
  to: { q: number; r: number };
  house: string;
}

export interface HexBoardProps {
  state: GameState;
  legalActions: Action[];
  selectedPiece: Piece | null;
  lastMove?: LastMoveInfo | null;
  clashEvent?: ComicClashEvent | null;
  onClashAnimationEnd?: () => void;
  comicAnimationsEnabled?: boolean;
  onSelectPiece: (piece: Piece | null) => void;
  onExecuteAction: (action: Action) => void;
}

export const HexBoard: React.FC<HexBoardProps> = ({
  state,
  legalActions,
  selectedPiece,
  lastMove,
  clashEvent,
  onClashAnimationEnd,
  comicAnimationsEnabled = true,
  onSelectPiece,
  onExecuteAction,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isShaking, setIsShaking] = useState(false);

  // Screen shake on critical siege or heavy impact (Bestia claw, Gigante fist)
  useEffect(() => {
    if (
      clashEvent &&
      comicAnimationsEnabled &&
      ((clashEvent.siegeCount ?? 0) >= 5 ||
        clashEvent.attackerType === 'BS' ||
        clashEvent.attackerType === 'GI' ||
        clashEvent.attackerType === 'CZ')
    ) {
      setIsShaking(true);
      const timer = setTimeout(() => setIsShaking(false), 500);
      return () => clearTimeout(timer);
    }
  }, [clashEvent?.id]);

  // Sovereign Besieged Reaction Screen state (by cellKey -> siege level: supports simultaneous multiple sovereigns)
  const [activeSovereignReactions, setActiveSovereignReactions] = useState<Record<CellKey, number>>({});
  const sovereignReactionTimersRef = useRef<
    Map<CellKey, { start?: ReturnType<typeof setTimeout>; end?: ReturnType<typeof setTimeout> }>
  >(new Map());

  useEffect(() => {
    // 1. Identify which sovereigns were touched/invaded or besieged by the last action
    const sovereignsMap = new Map<CellKey, number>();

    // A. From clash event (covers all touched enemy sovereigns during combat/move animations)
    if (clashEvent?.besiegedSovereigns && clashEvent.besiegedSovereigns.length > 0) {
      for (const sov of clashEvent.besiegedSovereigns) {
        sovereignsMap.set(sov.cellKey, sov.siegeCount);
      }
    }

    // B. Direct state analysis (covers standard moves, placements, and especially Nigromante SwapPiece exchanges)
    if (lastMove?.action) {
      const action = lastMove.action;
      const destinationCoords: AxialCoord[] = [];
      if ('to' in action && action.to) destinationCoords.push(action.to);
      if (action.type === 'SwapPiece' && 'from' in action && action.from) destinationCoords.push(action.from);

      for (const p of Object.values(state.pieces)) {
        if (
          p.type === 'SO' &&
          p.location === 'board' &&
          p.cellKey &&
          state.aliveHouses.includes(p.house)
        ) {
          const soCoord = keyToCoord(p.cellKey);
          const soNeighbors = getNeighbors(soCoord);

          // Check if touched by any piece arriving at a destination (at 'to' or 'from' in SwapPiece)
          const isTouchedByMove = destinationCoords.some((dest) => {
            const isAdjacent = soNeighbors.some((nb) => nb.q === dest.q && nb.r === dest.r);
            if (!isAdjacent) return false;
            const destKey = coordToKey(dest);
            const topPieceId = state.board[destKey]?.[state.board[destKey]!.length - 1];
            const topPiece = topPieceId ? state.pieces[topPieceId] : null;
            return topPiece ? topPiece.house !== p.house : lastMove.house !== p.house;
          });

          // Or did this Sovereign itself move/swap into enemy contact?
          const isSovereignMoved = destinationCoords.some((dest) => dest.q === soCoord.q && dest.r === soCoord.r);
          const hasEnemyNeighbor = soNeighbors.some((nb) => {
            const nbKey = coordToKey(nb);
            const topPieceId = state.board[nbKey]?.[state.board[nbKey]!.length - 1];
            return topPieceId && state.pieces[topPieceId]?.house !== p.house;
          });

          const currentSiege = sovereignSiegeCounts.get(p.cellKey) ?? 1;

          if (isTouchedByMove || (isSovereignMoved && hasEnemyNeighbor) || currentSiege >= 4) {
            if (!sovereignsMap.has(p.cellKey) || sovereignsMap.get(p.cellKey)! < currentSiege) {
              sovereignsMap.set(p.cellKey, currentSiege);
            }
          }
        }
      }
    }

    const sovereignsToAwaken: Array<{ cellKey: CellKey; level: number }> = Array.from(
      sovereignsMap.entries()
    ).map(([cellKey, level]) => ({ cellKey, level }));

    if (sovereignsToAwaken.length === 0) return;

    // 650ms delay if there is a clash combat VFX, or 50ms immediate delay
    const delay = (comicAnimationsEnabled && clashEvent) ? 650 : 50;

    // Awaken ALL touched sovereigns with independent timers
    for (const { cellKey, level } of sovereignsToAwaken) {
      const existing = sovereignReactionTimersRef.current.get(cellKey);
      if (existing?.start) clearTimeout(existing.start);
      if (existing?.end) clearTimeout(existing.end);

      const cellTimers: { start?: ReturnType<typeof setTimeout>; end?: ReturnType<typeof setTimeout> } = {};

      cellTimers.start = setTimeout(() => {
        setActiveSovereignReactions((prev) => ({
          ...prev,
          [cellKey]: level,
        }));
      }, delay);

      // Stays visible for 10 seconds, then dissolves over 1.8s (total 11.8s)
      cellTimers.end = setTimeout(() => {
        setActiveSovereignReactions((prev) => {
          const next = { ...prev };
          delete next[cellKey];
          return next;
        });
        sovereignReactionTimersRef.current.delete(cellKey);
      }, delay + 11800);

      sovereignReactionTimersRef.current.set(cellKey, cellTimers);
    }
  }, [clashEvent?.id, lastMove]);

  useEffect(() => {
    return () => {
      for (const timers of sovereignReactionTimersRef.current.values()) {
        if (timers.start) clearTimeout(timers.start);
        if (timers.end) clearTimeout(timers.end);
      }
      sovereignReactionTimersRef.current.clear();
    };
  }, []);

  // Pan & Zoom state
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [isDragging, setIsDragging] = useState(false);
  const dragStart = useRef({ x: 0, y: 0 });
  const hasDragged = useRef(false);

  // Center the view on initial load or reset
  const centerBoard = () => {
    if (containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      setPan({ x: rect.width / 2, y: rect.height / 2 });
      setZoom(1);
    }
  };

  useEffect(() => {
    centerBoard();
    window.addEventListener('resize', centerBoard);
    return () => window.removeEventListener('resize', centerBoard);
  }, []);

  const occupiedCellKeys = new Set<CellKey>(
    (Object.keys(state.board) as CellKey[]).filter((k) => (state.board[k]?.length ?? 0) > 0)
  );

  // Compute siege count around living Sovereigns
  const sovereignSiegeCounts = new Map<CellKey, number>();
  for (const p of Object.values(state.pieces)) {
    if (p.type === 'SO' && p.location === 'board' && p.cellKey && state.aliveHouses.includes(p.house)) {
      const soCoord = keyToCoord(p.cellKey);
      let count = 0;
      for (const nb of getNeighbors(soCoord)) {
        if (occupiedCellKeys.has(coordToKey(nb))) {
          count++;
        }
      }
      if (count >= 1) {
        sovereignSiegeCounts.set(p.cellKey, count);
      }
    }
  }

  const displayCells = new Set<CellKey>(occupiedCellKeys);

  // Always show (0,0) if empty board
  if (displayCells.size === 0) {
    displayCells.add('0,0');
  } else {
    // Add neighbor perimeter
    for (const occ of occupiedCellKeys) {
      for (const nb of getNeighbors(keyToCoord(occ))) {
        displayCells.add(coordToKey(nb));
      }
    }
  }

  // Ensure last move cells are in displayCells
  if (lastMove?.from) {
    displayCells.add(coordToKey(lastMove.from));
  }
  if (lastMove?.to) {
    displayCells.add(coordToKey(lastMove.to));
  }

  // Map of candidate target cells based on selection or current turn
  const actionableCandidates = new Map<CellKey, { action: Action; type: 'place' | 'move' | 'climb' | 'swap' | 'exile' }>();

  for (const act of legalActions) {
    if (act.type === 'PlacePiece') {
      // If a hand piece is selected (or matching type), show its placement cells
      if (selectedPiece && selectedPiece.location === 'hand') {
        const actingPiece = state.pieces[act.pieceId];
        if (actingPiece && actingPiece.type === selectedPiece.type) {
          const destKey = coordToKey(act.to);
          actionableCandidates.set(destKey, { action: act, type: 'place' });
          displayCells.add(destKey);
        }
      }
    } else if (act.type === 'MovePiece') {
      if (selectedPiece && selectedPiece.location === 'board' && selectedPiece.id === act.pieceId) {
        const destKey = coordToKey(act.to);
        actionableCandidates.set(destKey, { action: act, type: 'move' });
        displayCells.add(destKey);
      }
    } else if (act.type === 'ClimbStack') {
      if (selectedPiece && selectedPiece.location === 'board' && selectedPiece.id === act.pieceId) {
        const destKey = coordToKey(act.to);
        actionableCandidates.set(destKey, { action: act, type: 'climb' });
        displayCells.add(destKey);
      }
    } else if (act.type === 'DescendStack') {
      if (selectedPiece && selectedPiece.location === 'board' && selectedPiece.id === act.pieceId) {
        const destKey = coordToKey(act.to);
        actionableCandidates.set(destKey, { action: act, type: 'move' });
        displayCells.add(destKey);
      }
    } else if (act.type === 'SwapPiece') {
      if (selectedPiece && selectedPiece.location === 'board' && selectedPiece.id === act.pieceId) {
        const destKey = coordToKey(act.to);
        actionableCandidates.set(destKey, { action: act, type: 'swap' });
        displayCells.add(destKey);
      }
    } else if (act.type === 'ExilePiece') {
      if (selectedPiece && selectedPiece.location === 'board' && selectedPiece.id === act.pieceId) {
        const target = state.pieces[act.targetPieceId];
        if (target?.cellKey) {
          actionableCandidates.set(target.cellKey, { action: act, type: 'exile' });
          displayCells.add(target.cellKey);
        }
      }
    }
  }

  const handlePointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    setIsDragging(true);
    hasDragged.current = false;
    dragStart.current = { x: e.clientX - pan.x, y: e.clientY - pan.y };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDragging) return;
    const dx = e.clientX - (dragStart.current.x + pan.x);
    const dy = e.clientY - (dragStart.current.y + pan.y);
    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
      hasDragged.current = true;
    }
    setPan({
      x: e.clientX - dragStart.current.x,
      y: e.clientY - dragStart.current.y,
    });
  };

  const handlePointerUp = () => {
    setIsDragging(false);
  };

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.1 : 0.9;
    setZoom((prev) => Math.min(Math.max(prev * factor, 0.4), 2.5));
  };

  const currentHouse = state.aliveHouses[state.currentHouseIndex] ?? 'red';
  const HOUSE_AMBIENT_COLORS: Record<string, { inner: string; outer: string }> = {
    red: { inner: 'rgba(185, 28, 28, 0.15)', outer: '#020617' },
    blue: { inner: 'rgba(29, 78, 216, 0.15)', outer: '#020617' },
    green: { inner: 'rgba(21, 128, 61, 0.15)', outer: '#020617' },
    amber: { inner: 'rgba(180, 83, 9, 0.15)', outer: '#020617' },
  };
  const ambient = HOUSE_AMBIENT_COLORS[currentHouse] ?? { inner: 'rgba(30, 41, 59, 0.4)', outer: '#020617' };

  const boardCellPixels: BoardCellPixel[] = Array.from(displayCells).map((cellKey) => {
    const coord = keyToCoord(cellKey);
    const pos = hexToPixel(coord, HEX_SIZE);
    const stack = state.board[cellKey] ?? [];
    return { x: pos.x, y: pos.y, hasPiece: stack.length > 0 };
  });

  return (
    <div
      ref={containerRef}
      className={`relative w-full h-full overflow-hidden select-none bg-slate-950 ${isShaking ? 'animate-comic-shake' : ''}`}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onWheel={handleWheel}
      style={{ cursor: isDragging ? 'grabbing' : 'default' }}
    >
      <svg className="w-full h-full pointer-events-auto">
        <defs>
          <radialGradient id="bg-glow" cx="50%" cy="50%" r="65%">
            <stop offset="0%" stopColor={ambient.inner} className="transition-colors duration-700" />
            <stop offset="65%" stopColor="#0a0f1d" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#020617" stopOpacity="0.98" />
          </radialGradient>
        </defs>
        <rect width="100%" height="100%" fill="url(#bg-glow)" pointerEvents="none" />

        <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
          {Array.from(displayCells).map((cellKey) => {
            const coord = keyToCoord(cellKey);
            const pos = hexToPixel(coord, HEX_SIZE);
            const stack = state.board[cellKey] ?? [];
            const pieceStack = stack.map((id) => state.pieces[id]!).filter(Boolean);
            const topPiece = pieceStack.length > 0 ? pieceStack[pieceStack.length - 1] : null;

            const cand = actionableCandidates.get(cellKey);
            const isSelected = selectedPiece?.cellKey === cellKey;

            const handleCellClick = (e: React.MouseEvent) => {
              e.stopPropagation();
              if (hasDragged.current) return;

              // 1. If clicking a legal candidate target, EXECUTE ACTION!
              if (cand) {
                onExecuteAction(cand.action);
                return;
              }

              // 2. If clicking an occupied friendly piece, SELECT IT!
              const currentHouse = state.aliveHouses[state.currentHouseIndex];
              if (topPiece && topPiece.house === currentHouse && topPiece.location !== 'ruin') {
                onSelectPiece(isSelected ? null : topPiece);
                return;
              }

              // 3. Otherwise deselect
              onSelectPiece(null);
            };

            const isLastOrigin = lastMove?.from ? (lastMove.from.q === coord.q && lastMove.from.r === coord.r) : false;
            const isLastTarget = lastMove?.to ? (lastMove.to.q === coord.q && lastMove.to.r === coord.r) : false;
            const siegeCount = sovereignSiegeCounts.get(cellKey);
            const reactionLevel = activeSovereignReactions[cellKey];
            const isSovereignReactionActive = reactionLevel !== undefined;

            return (
              <BoardHex
                key={cellKey}
                q={coord.q}
                r={coord.r}
                x={pos.x}
                y={pos.y}
                pieces={pieceStack}
                isCandidate={Boolean(cand)}
                candidateType={cand?.type}
                isSelected={isSelected}
                isLastMoveOrigin={isLastOrigin}
                isLastMoveTarget={isLastTarget}
                siegeDangerCount={siegeCount}
                isSovereignReactionActive={isSovereignReactionActive}
                sovereignReactionLevel={reactionLevel}
                onClick={handleCellClick}
              />
            );
          })}

          {/* Last Move Trajectory Curved Arc */}
          {lastMove?.from && lastMove?.to && (() => {
            const fromPos = hexToPixel(lastMove.from, HEX_SIZE);
            const toPos = hexToPixel(lastMove.to, HEX_SIZE);
            const midX = (fromPos.x + toPos.x) / 2;
            const midY = (fromPos.y + toPos.y) / 2 - 28; // Arc curvature elevation
            const pathD = `M ${fromPos.x} ${fromPos.y} Q ${midX} ${midY} ${toPos.x} ${toPos.y}`;

            return (
              <g pointerEvents="none" className="transition-opacity duration-500">
                <path
                  d={pathD}
                  fill="none"
                  stroke="rgba(245, 158, 11, 0.4)"
                  strokeWidth="3.5"
                  strokeDasharray="6 4"
                  className="animate-pulse"
                />
                <circle cx={fromPos.x} cy={fromPos.y} r="3" fill="#f59e0b" opacity="0.8" />
                <circle cx={toPos.x} cy={toPos.y} r="4" fill="#fbbf24" />
              </g>
            );
          })()}

        </g>
      </svg>

      {/* Mobile-Safe 60FPS Canvas Combat Sprites, Celestial Light Beam & 10s Elemental Particle Layer */}
      <CanvasClashVfxLayer
        clash={clashEvent ?? null}
        pan={pan}
        zoom={zoom}
        boardCells={boardCellPixels}
        enabled={comicAnimationsEnabled}
        onAnimationEnd={onClashAnimationEnd}
      />

      {/* Screen Danger Vignette Flash on 5/6 Sovereign Critical Siege */}
      {isShaking && clashEvent?.siegeCount === 5 && (
        <div className="pointer-events-none fixed inset-0 comic-danger-vignette z-40" />
      )}

      {/* Floating Controls */}
      <div className="absolute bottom-6 right-6 flex flex-col gap-2 z-10 pointer-events-auto">
        <button
          onClick={() => setZoom((z) => Math.min(z * 1.2, 2.5))}
          className="w-10 h-10 rounded-full bg-slate-800/90 backdrop-blur border border-slate-700 text-white font-bold hover:bg-slate-700 flex items-center justify-center shadow-lg transition-transform active:scale-90"
          title="Zoom In"
        >
          +
        </button>
        <button
          onClick={() => setZoom((z) => Math.max(z * 0.8, 0.4))}
          className="w-10 h-10 rounded-full bg-slate-800/90 backdrop-blur border border-slate-700 text-white font-bold hover:bg-slate-700 flex items-center justify-center shadow-lg transition-transform active:scale-90"
          title="Zoom Out"
        >
          -
        </button>
        <button
          onClick={centerBoard}
          className="w-10 h-10 rounded-full bg-slate-800/90 backdrop-blur border border-slate-700 text-white text-base hover:bg-slate-700 flex items-center justify-center shadow-lg transition-transform active:scale-90"
          title="Centrar Tablero"
        >
          ⌖
        </button>
      </div>
    </div>
  );
};
