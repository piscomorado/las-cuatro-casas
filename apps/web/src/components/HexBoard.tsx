import React, { useRef, useState, useEffect } from 'react';
import { GameState, Action, CellKey, Piece, AxialCoord, getNeighbors, coordToKey, keyToCoord } from '@lcch/engine';
import { BoardHex, HexGlideAnimation } from './BoardHex';
import { hexToPixel, HEX_SIZE } from '../utils/hexMath';
import { CanvasClashVfxLayer, BoardCellPixel, ComicClashEvent } from './CanvasClashVfxLayer';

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

  // Sovereign Besieged Reaction Screen state (by cellKey -> siege level + unique triggerId)
  const [activeSovereignReactions, setActiveSovereignReactions] = useState<
    Record<CellKey, { level: number; triggerId: number }>
  >({});
  const sovereignReactionTimersRef = useRef<
    Map<CellKey, { start?: ReturnType<typeof setTimeout>; end?: ReturnType<typeof setTimeout> }>
  >(new Map());
  const lastHandledClashIdRef = useRef<string | null>(null);
  const reactionTriggerSeqRef = useRef<number>(0);

  // Helper: compute live siege level (1..6) for a living Sovereign ONLY when at least 1 living enemy is besieging it
  const computeLiveEnemySiege = (soPiece: Piece): number => {
    if (!soPiece.cellKey || soPiece.type !== 'SO' || soPiece.location !== 'board' || !state.aliveHouses.includes(soPiece.house)) {
      return 0;
    }
    const soCoord = keyToCoord(soPiece.cellKey);
    let occupiedCount = 0;
    let enemyCount = 0;
    for (const nb of getNeighbors(soCoord)) {
      const nbKey = coordToKey(nb);
      const nbStack = state.board[nbKey];
      if (nbStack && nbStack.length > 0) {
        occupiedCount++;
        const topId = nbStack[nbStack.length - 1];
        const topP = topId ? state.pieces[topId] : null;
        if (topP && topP.location !== 'ruin' && topP.house !== soPiece.house) {
          enemyCount++;
        }
      }
    }
    const ownStack = state.board[soPiece.cellKey];
    const ownTopId = ownStack && ownStack.length > 0 ? ownStack[ownStack.length - 1] : null;
    const ownTopP = ownTopId ? state.pieces[ownTopId] : null;
    if (ownTopP && ownTopP.location !== 'ruin' && ownTopP.house !== soPiece.house) {
      enemyCount++;
    }
    if (enemyCount === 0) return 0;
    return Math.max(1, occupiedCount);
  };

  useEffect(() => {
    // 0. Prune any active Sovereign face whose Sovereign moved away, fell, or is no longer besieged by an enemy
    const currentlyBesiegedKeys = new Set<CellKey>();
    for (const p of Object.values(state.pieces)) {
      if (p.type === 'SO' && p.location === 'board' && p.cellKey && computeLiveEnemySiege(p) > 0) {
        currentlyBesiegedKeys.add(p.cellKey);
      }
    }

    setActiveSovereignReactions((prev) => {
      let changed = false;
      const next: Record<CellKey, { level: number; triggerId: number }> = {};
      for (const [k, val] of Object.entries(prev) as Array<[CellKey, { level: number; triggerId: number }]>) {
        if (currentlyBesiegedKeys.has(k)) {
          next[k] = val;
        } else {
          changed = true;
          const t = sovereignReactionTimersRef.current.get(k);
          if (t?.start) clearTimeout(t.start);
          if (t?.end) clearTimeout(t.end);
          sovereignReactionTimersRef.current.delete(k);
        }
      }
      return changed ? next : prev;
    });

    // 1. Identify which sovereigns were genuinely touched/besieged by THIS action (never replay stale clashEvent!)
    const sovereignsMap = new Map<CellKey, number>();

    // A. From a BRAND-NEW clash event only (and only for Sovereigns still alive & under enemy siege)
    const isFreshClash = Boolean(clashEvent?.id && clashEvent.id !== lastHandledClashIdRef.current);
    if (isFreshClash && clashEvent) {
      lastHandledClashIdRef.current = clashEvent.id;
      if (clashEvent.besiegedSovereigns && clashEvent.besiegedSovereigns.length > 0) {
        for (const sov of clashEvent.besiegedSovereigns) {
          if (currentlyBesiegedKeys.has(sov.cellKey)) {
            sovereignsMap.set(sov.cellKey, sov.siegeCount);
          }
        }
      }
    }

    // B. Direct state analysis (covers when animations are disabled or non-clash Sovereign enemy contact)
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
          const currentSiege = computeLiveEnemySiege(p);
          if (currentSiege === 0) continue; // Never activate Sovereign face if 0 enemies are besieging it!

          const soCoord = keyToCoord(p.cellKey);
          const soNeighbors = getNeighbors(soCoord);

          // Check if touched by any living enemy piece arriving at a destination (adjacent or climbing directly onto it)
          const isTouchedByMove = destinationCoords.some((dest) => {
            const isSameCell = dest.q === soCoord.q && dest.r === soCoord.r;
            const isAdjacent = soNeighbors.some((nb) => nb.q === dest.q && nb.r === dest.r);
            if (!isAdjacent && !isSameCell) return false;
            const destKey = coordToKey(dest);
            const topPieceId = state.board[destKey]?.[state.board[destKey]!.length - 1];
            const topPiece = topPieceId ? state.pieces[topPieceId] : null;
            return Boolean(topPiece && topPiece.location !== 'ruin' && topPiece.house !== p.house);
          });

          // Or did this Sovereign itself move/swap into living enemy contact?
          const isSovereignMoved = destinationCoords.some((dest) => dest.q === soCoord.q && dest.r === soCoord.r);

          if (isTouchedByMove || isSovereignMoved) {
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

    // 1050ms delay synced with cinematic impact hitstop frame (~1.08s), or 50ms immediate delay
    const delay = (comicAnimationsEnabled && isFreshClash) ? 1050 : 50;

    // Awaken ALL touched sovereigns with independent timers and fresh triggerIds
    for (const { cellKey, level } of sovereignsToAwaken) {
      const existing = sovereignReactionTimersRef.current.get(cellKey);
      if (existing?.start) clearTimeout(existing.start);
      if (existing?.end) clearTimeout(existing.end);

      const triggerId = ++reactionTriggerSeqRef.current;
      const cellTimers: { start?: ReturnType<typeof setTimeout>; end?: ReturnType<typeof setTimeout> } = {};

      cellTimers.start = setTimeout(() => {
        setActiveSovereignReactions((prev) => ({
          ...prev,
          [cellKey]: { level, triggerId },
        }));
      }, delay);

      // Stays visible for 10 seconds, then dissolves over 1.8s (total 11.8s)
      cellTimers.end = setTimeout(() => {
        setActiveSovereignReactions((prev) => {
          if (prev[cellKey]?.triggerId !== triggerId) return prev;
          const next = { ...prev };
          delete next[cellKey];
          return next;
        });
        sovereignReactionTimersRef.current.delete(cellKey);
      }, delay + 11800);

      sovereignReactionTimersRef.current.set(cellKey, cellTimers);
    }
  }, [clashEvent?.id, lastMove]);

  // Smooth 380ms hex piece glide / 280ms placement settle state
  const [activeGlides, setActiveGlides] = useState<Record<CellKey, HexGlideAnimation>>({});
  const glideSeqRef = useRef(0);
  const glideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (glideTimerRef.current) {
      clearTimeout(glideTimerRef.current);
      glideTimerRef.current = null;
    }

    if (!lastMove?.action || !lastMove.to) {
      setActiveGlides({});
      return;
    }

    const action = lastMove.action;
    const nextGlides: Record<CellKey, HexGlideAnimation> = {};

    if (action.type === 'SwapPiece' && lastMove.from) {
      const fromKey = coordToKey(lastMove.from);
      const toKey = coordToKey(lastMove.to);
      const fromPos = hexToPixel(lastMove.from, HEX_SIZE);
      const toPos = hexToPixel(lastMove.to, HEX_SIZE);
      const idA = ++glideSeqRef.current;
      const idB = ++glideSeqRef.current;
      nextGlides[toKey] = {
        id: idA,
        mode: 'glide',
        dx: fromPos.x - toPos.x,
        dy: fromPos.y - toPos.y,
        arcY: -20,
        midScale: 1.12,
      };
      nextGlides[fromKey] = {
        id: idB,
        mode: 'glide',
        dx: toPos.x - fromPos.x,
        dy: toPos.y - fromPos.y,
        arcY: 20,
        midScale: 1.08,
      };
    } else if (lastMove.from) {
      const toKey = coordToKey(lastMove.to);
      const fromPos = hexToPixel(lastMove.from, HEX_SIZE);
      const toPos = hexToPixel(lastMove.to, HEX_SIZE);
      const isElevated =
        action.type === 'ClimbStack' ||
        action.type === 'DescendStack' ||
        (action.type === 'MovePiece' &&
          (action.moveKind === 'cz' || action.moveKind === 'bs' || action.moveKind === 'ex'));
      nextGlides[toKey] = {
        id: ++glideSeqRef.current,
        mode: 'glide',
        dx: fromPos.x - toPos.x,
        dy: fromPos.y - toPos.y,
        arcY: isElevated ? -18 : -7,
        midScale: isElevated ? 1.12 : 1.06,
      };
    } else if (action.type === 'PlacePiece') {
      const toKey = coordToKey(lastMove.to);
      nextGlides[toKey] = {
        id: ++glideSeqRef.current,
        mode: 'place',
        dx: 0,
        dy: 0,
        arcY: 0,
        midScale: 1,
      };
    }

    setActiveGlides(nextGlides);
    if (Object.keys(nextGlides).length > 0) {
      glideTimerRef.current = setTimeout(() => {
        setActiveGlides({});
        glideTimerRef.current = null;
      }, 440);
    }

    return () => {
      if (glideTimerRef.current) {
        clearTimeout(glideTimerRef.current);
        glideTimerRef.current = null;
      }
    };
  }, [lastMove]);

  useEffect(() => {
    return () => {
      for (const timers of sovereignReactionTimersRef.current.values()) {
        if (timers.start) clearTimeout(timers.start);
        if (timers.end) clearTimeout(timers.end);
      }
      sovereignReactionTimersRef.current.clear();
    };
  }, []);

  // Pan & Zoom state (MIN_ZOOM = 0.15 allows full-board zoom-out on small mobile screens)
  const MIN_ZOOM = 0.15;
  const MAX_ZOOM = 2.5;
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [isDragging, setIsDragging] = useState(false);
  const panRef = useRef(pan);
  const zoomRef = useRef(zoom);
  panRef.current = pan;
  zoomRef.current = zoom;

  const dragStart = useRef({ x: 0, y: 0 });
  const hasDragged = useRef(false);
  const activePointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchStartRef = useRef<{
    distance: number;
    zoom: number;
    worldMidX: number;
    worldMidY: number;
  } | null>(null);
  const lastContainerSizeRef = useRef<{ w: number; h: number }>({ w: 0, h: 0 });

  // Center the view on initial load
  const centerBoard = () => {
    if (containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      lastContainerSizeRef.current = { w: rect.width, h: rect.height };
      setPan({ x: rect.width / 2, y: rect.height / 2 });
      setZoom(1);
    }
  };

  useEffect(() => {
    centerBoard();
    // On orientation / major viewport changes, adjust pan smoothly by half-delta without resetting user's zoom!
    const handleResize = () => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const prev = lastContainerSizeRef.current;
      if (prev.w > 0 && prev.h > 0) {
        const dx = (rect.width - prev.w) / 2;
        const dy = (rect.height - prev.h) / 2;
        if (Math.abs(dx) > 1 || Math.abs(dy) > 1) {
          setPan((p) => ({ x: p.x + dx, y: p.y + dy }));
        }
      }
      lastContainerSizeRef.current = { w: rect.width, h: rect.height };
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Prevent iOS Safari native page pinch-zoom inside the board container so 2-finger board pinch works smoothly
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const preventGesture = (e: Event) => e.preventDefault();
    el.addEventListener('gesturestart', preventGesture, { passive: false });
    el.addEventListener('gesturechange', preventGesture, { passive: false });
    return () => {
      el.removeEventListener('gesturestart', preventGesture);
      el.removeEventListener('gesturechange', preventGesture);
    };
  }, []);

  // Auto-frame defeated Sovereign on screen whenever a Fatality triggers so it's never off-screen on mobile
  useEffect(() => {
    if (!clashEvent?.isFatal || !clashEvent.sovereignPixel || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const sov = clashEvent.sovereignPixel;
    const curZoom = zoomRef.current;
    const targetZoom = Math.min(Math.max(curZoom, rect.width < 500 ? 0.62 : 0.78), 1.05);
    setZoom(targetZoom);
    setPan({
      x: rect.width / 2 - sov.x * targetZoom,
      y: rect.height / 2 - sov.y * targetZoom,
    });
  }, [clashEvent?.id]);

  // Zoom smoothly anchored around a specific screen point inside the container
  const zoomAroundPoint = (targetZoom: number, screenX: number, screenY: number) => {
    const clamped = Math.min(Math.max(targetZoom, MIN_ZOOM), MAX_ZOOM);
    const prevZoom = zoomRef.current;
    const prevPan = panRef.current;
    const worldX = (screenX - prevPan.x) / prevZoom;
    const worldY = (screenY - prevPan.y) / prevZoom;
    setZoom(clamped);
    setPan({
      x: screenX - worldX * clamped,
      y: screenY - worldY * clamped,
    });
  };

  const zoomByFactorAtCenter = (factor: number) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    zoomAroundPoint(zoomRef.current * factor, rect.width / 2, rect.height / 2);
  };

  const occupiedCellKeys = new Set<CellKey>(
    (Object.keys(state.board) as CellKey[]).filter((k) => (state.board[k]?.length ?? 0) > 0)
  );

  // Compute siege level around living Sovereigns ONLY when at least 1 living enemy is besieging them
  const sovereignSiegeCounts = new Map<CellKey, number>();
  for (const p of Object.values(state.pieces)) {
    if (p.type === 'SO' && p.location === 'board' && p.cellKey && state.aliveHouses.includes(p.house)) {
      const liveSiege = computeLiveEnemySiege(p);
      if (liveSiege >= 1) {
        sovereignSiegeCounts.set(p.cellKey, liveSiege);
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

    activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (activePointersRef.current.size === 1) {
      setIsDragging(true);
      hasDragged.current = false;
      pinchStartRef.current = null;
      dragStart.current = { x: e.clientX - panRef.current.x, y: e.clientY - panRef.current.y };
    } else if (activePointersRef.current.size === 2 && containerRef.current) {
      // Begin 2-finger pinch-to-zoom + 2-finger pan
      const pts = Array.from(activePointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const rect = containerRef.current.getBoundingClientRect();
      const midX = (pts[0].x + pts[1].x) / 2 - rect.left;
      const midY = (pts[0].y + pts[1].y) / 2 - rect.top;

      hasDragged.current = true;
      setIsDragging(true);
      pinchStartRef.current = {
        distance: Math.max(dist, 10),
        zoom: zoomRef.current,
        worldMidX: (midX - panRef.current.x) / zoomRef.current,
        worldMidY: (midY - panRef.current.y) / zoomRef.current,
      };
    }
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!activePointersRef.current.has(e.pointerId)) return;
    activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (activePointersRef.current.size === 2 && pinchStartRef.current && containerRef.current) {
      const pts = Array.from(activePointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const rect = containerRef.current.getBoundingClientRect();
      const midX = (pts[0].x + pts[1].x) / 2 - rect.left;
      const midY = (pts[0].y + pts[1].y) / 2 - rect.top;

      const scaleFactor = dist / pinchStartRef.current.distance;
      const nextZoom = Math.min(Math.max(pinchStartRef.current.zoom * scaleFactor, MIN_ZOOM), MAX_ZOOM);

      hasDragged.current = true;
      setZoom(nextZoom);
      setPan({
        x: midX - pinchStartRef.current.worldMidX * nextZoom,
        y: midY - pinchStartRef.current.worldMidY * nextZoom,
      });
      return;
    }

    if (activePointersRef.current.size === 1 && isDragging) {
      const dx = e.clientX - (dragStart.current.x + panRef.current.x);
      const dy = e.clientY - (dragStart.current.y + panRef.current.y);
      if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
        hasDragged.current = true;
      }
      setPan({
        x: e.clientX - dragStart.current.x,
        y: e.clientY - dragStart.current.y,
      });
    }
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    activePointersRef.current.delete(e.pointerId);

    if (activePointersRef.current.size < 2) {
      pinchStartRef.current = null;
    }

    if (activePointersRef.current.size === 1) {
      // Smoothly transition remaining finger to 1-finger pan without jumping
      const remaining = Array.from(activePointersRef.current.values())[0];
      dragStart.current = { x: remaining.x - panRef.current.x, y: remaining.y - panRef.current.y };
      setIsDragging(true);
    } else if (activePointersRef.current.size === 0) {
      setIsDragging(false);
    }
  };

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const factor = e.deltaY < 0 ? 1.12 : 0.88;
    zoomAroundPoint(zoomRef.current * factor, e.clientX - rect.left, e.clientY - rect.top);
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

  // Fit entire board bounding box cleanly inside the current viewport (ideal for mobile late-game!)
  const fitBoardToView = () => {
    if (!containerRef.current || boardCellPixels.length === 0) {
      centerBoard();
      return;
    }
    const rect = containerRef.current.getBoundingClientRect();
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;

    for (const cell of boardCellPixels) {
      if (cell.x < minX) minX = cell.x;
      if (cell.x > maxX) maxX = cell.x;
      if (cell.y < minY) minY = cell.y;
      if (cell.y > maxY) maxY = cell.y;
    }

    const padX = HEX_SIZE * 1.4;
    const padY = HEX_SIZE * 1.5;
    const boardW = Math.max(HEX_SIZE * 3, maxX - minX + padX * 2);
    const boardH = Math.max(HEX_SIZE * 3, maxY - minY + padY * 2);

    // Reserve safe vertical margins for top HUD & bottom HandTray so lowest hexes never tuck behind the tray
    const topInset = 56;
    const bottomInset = rect.width < 640 ? 175 : 135;
    const availW = Math.max(120, rect.width - 28);
    const availH = Math.max(120, rect.height - topInset - bottomInset);
    const targetZoom = Math.min(Math.max(Math.min(availW / boardW, availH / boardH), MIN_ZOOM), 1.05);

    const centerX = (minX + maxX) / 2;
    const centerY = (minY + maxY) / 2;
    const safeCenterY = topInset + availH / 2;

    setZoom(targetZoom);
    setPan({
      x: rect.width / 2 - centerX * targetZoom,
      y: safeCenterY - centerY * targetZoom,
    });
  };

  return (
    <div
      ref={containerRef}
      className={`relative w-full h-full overflow-hidden select-none touch-none bg-slate-950 ${isShaking ? 'animate-comic-shake' : ''}`}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onPointerLeave={handlePointerUp}
      onWheel={handleWheel}
      style={{ cursor: isDragging ? 'grabbing' : 'default', touchAction: 'none' }}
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
          {Array.from(displayCells)
            .sort((a, b) => {
              const aGlide = activeGlides[a] ? 1 : 0;
              const bGlide = activeGlides[b] ? 1 : 0;
              return aGlide - bGlide;
            })
            .map((cellKey) => {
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
            const reaction = activeSovereignReactions[cellKey];
            const isSovereignReactionActive = reaction !== undefined;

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
                sovereignReactionLevel={reaction?.level}
                sovereignReactionTriggerId={reaction?.triggerId}
                glideAnimation={activeGlides[cellKey]}
                onClick={handleCellClick}
              />
            );
          })}

          {/* Last Move Trajectory Curved Arc (Animated directional flow + glowing traveler orb + arrowhead) */}
          {lastMove?.from && lastMove?.to && (() => {
            const fromPos = hexToPixel(lastMove.from, HEX_SIZE);
            const toPos = hexToPixel(lastMove.to, HEX_SIZE);
            const midX = (fromPos.x + toPos.x) / 2;
            const midY = (fromPos.y + toPos.y) / 2 - 30; // Arc curvature elevation
            const pathD = `M ${fromPos.x} ${fromPos.y} Q ${midX} ${midY} ${toPos.x} ${toPos.y}`;
            // Tangent angle arriving at toPos from quadratic Bezier control point (midX, midY)
            const angleDeg = (Math.atan2(toPos.y - midY, toPos.x - midX) * 180) / Math.PI;

            return (
              <g pointerEvents="none">
                {/* Soft amber glow under-path */}
                <path
                  d={pathD}
                  fill="none"
                  stroke="rgba(245, 158, 11, 0.28)"
                  strokeWidth="7"
                  strokeLinecap="round"
                />
                {/* Animated directional flowing dashed trajectory */}
                <path
                  d={pathD}
                  fill="none"
                  stroke="#fbbf24"
                  strokeWidth="2.8"
                  strokeDasharray="8 5"
                  strokeLinecap="round"
                  className="trajectory-arc-flow"
                />
                {/* Glowing traveler comet gliding from origin to destination */}
                <circle r="4.2" fill="#fef08a" opacity="0.95">
                  <animateMotion dur="1.15s" repeatCount="indefinite" path={pathD} />
                </circle>
                {/* Origin anchor ring */}
                <circle cx={fromPos.x} cy={fromPos.y} r="5.5" fill="rgba(245, 158, 11, 0.25)" stroke="#f59e0b" strokeWidth="1.8" />
                <circle cx={fromPos.x} cy={fromPos.y} r="2.2" fill="#fef08a" />
                {/* Directional arrowhead at destination */}
                <g transform={`translate(${toPos.x}, ${toPos.y}) rotate(${angleDeg})`}>
                  <polygon points="2,0 -9,-5.5 -6.5,0 -9,5.5" fill="#fbbf24" stroke="#78350f" strokeWidth="0.9" />
                </g>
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

      {/* Floating Zoom & Fit Controls (Positioned below Menu on mobile so they never overlap HandTray) */}
      <div
        className="absolute top-20 right-3 sm:top-auto sm:bottom-6 sm:right-6 flex flex-col items-center gap-2 z-30 pointer-events-auto"
        onPointerDown={(e) => e.stopPropagation()}
      >
        <div className="px-2 py-0.5 rounded-full bg-slate-900/90 border border-slate-700/80 text-[10px] font-bold text-slate-300 shadow select-none">
          {Math.round(zoom * 100)}%
        </div>
        <button
          onClick={() => zoomByFactorAtCenter(1.25)}
          className="w-10 h-10 rounded-full bg-slate-800/95 backdrop-blur border border-slate-600 text-white text-lg font-bold hover:bg-slate-700 flex items-center justify-center shadow-lg transition-transform active:scale-90"
          title="Acercar (Zoom In)"
          aria-label="Acercar tablero"
        >
          +
        </button>
        <button
          onClick={() => zoomByFactorAtCenter(0.78)}
          className="w-10 h-10 rounded-full bg-slate-800/95 backdrop-blur border border-slate-600 text-white text-lg font-bold hover:bg-slate-700 flex items-center justify-center shadow-lg transition-transform active:scale-90"
          title="Alejar (Zoom Out)"
          aria-label="Alejar tablero"
        >
          −
        </button>
        <button
          onClick={fitBoardToView}
          className="w-10 h-10 rounded-full bg-amber-600/90 backdrop-blur border border-amber-400/70 text-white text-base font-bold hover:bg-amber-500 flex items-center justify-center shadow-lg transition-transform active:scale-90"
          title="Ver Tablero Completo (Encuadrar todo)"
          aria-label="Ver tablero completo"
        >
          ⛶
        </button>
      </div>
    </div>
  );
};
