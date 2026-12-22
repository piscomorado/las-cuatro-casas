import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  initGame,
  applyAction,
  getLegalMoves,
  GameState,
  Piece,
  Action,
  House,
  HOUSES,
  getBotAction,
  BotDifficulty,
  getNeighbors,
  coordToKey,
  keyToCoord,
  PieceType,
  CellKey,
  AxialCoord,
} from '@lcch/engine';
import { HexBoard, LastMoveInfo } from './components/HexBoard';
import { HandTray } from './components/HandTray';
import { ManualModal } from './components/ManualModal';
import { OnlineLobbyModal } from './components/OnlineLobbyModal';
import { ComicClashEvent } from './components/CanvasClashVfxLayer';
import { ComicStartScreen } from './components/ComicStartScreen';
import { LoadingScreen } from './components/LoadingScreen';
import { FinalVictoryOverlay } from './components/FinalVictoryOverlay';
import { DefeatOverlay } from './components/DefeatOverlay';
import { OracleTutorialModal } from './components/OracleTutorialModal';
import { GrimoireModal } from './components/GrimoireModal';
import { DailyChallengeModal } from './components/DailyChallengeModal';
import {
  loadPlayerProgress,
  grantOracleSeal,
  unlockFatality,
  recordDailySolved,
  computeAndRecordMatchOutcome,
  isTodayDailySolved,
  PlayerProgress,
  MatchTacticalSummary,
  FatalityEntry,
} from './utils/playerProgress';
import { hexToPixel, HEX_SIZE } from './utils/hexMath';
import { sounds } from './utils/soundEffects';
import { OnlineMultiplayerManager, OnlineRole, PlayerInfo } from './utils/onlineMultiplayer';
import { startVfxPreloading } from './utils/vfxSpriteCache';

export const App: React.FC = () => {
  // Initial App loading screen
  const [isLoadingApp, setIsLoadingApp] = useState(true);

  useEffect(() => {
    startVfxPreloading();
  }, []);

  // Game setup configuration
  const [hasStartedGame, setHasStartedGame] = useState(false);
  const [numHouses, setNumHouses] = useState<2 | 3 | 4>(4);
  const [gameMode, setGameMode] = useState<'pvp' | 'bot'>('bot');
  const [humanHouse, setHumanHouse] = useState<House>('red');
  const [botDifficulty, setBotDifficulty] = useState<BotDifficulty>('medium');
  const [isManualOpen, setIsManualOpen] = useState(false);
  const [isOracleTutorialOpen, setIsOracleTutorialOpen] = useState(false);
  const [isGrimoireOpen, setIsGrimoireOpen] = useState(false);
  const [isDailyOpen, setIsDailyOpen] = useState(false);
  const [playerProgress, setPlayerProgress] = useState<PlayerProgress>(() => loadPlayerProgress());
  const [matchSummary, setMatchSummary] = useState<MatchTacticalSummary | null>(null);
  const lastUnlockedFatalityRef = useRef<FatalityEntry | null>(null);
  const recordedMatchIdRef = useRef<string | null>(null);
  const [isSetupOpen, setIsSetupOpen] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [lastMove, setLastMove] = useState<LastMoveInfo | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  // Online Multiplayer State
  const [isOnlineModalOpen, setIsOnlineModalOpen] = useState(false);
  const [onlineStatus, setOnlineStatus] = useState<'disconnected' | 'connecting' | 'connected' | 'hosting'>('disconnected');
  const [onlineRole, setOnlineRole] = useState<OnlineRole>('host');
  const [onlineMyHouse, setOnlineMyHouse] = useState<House>('red');
  const [onlineRoomId, setOnlineRoomId] = useState<string>('');
  const [connectedPlayers, setConnectedPlayers] = useState<PlayerInfo[]>([]);
  const [onlineErrorMessage, setOnlineErrorMessage] = useState<string | null>(null);
  const multiplayerManagerRef = useRef<OnlineMultiplayerManager | null>(null);

  // Comic Clash Animation & Outcome Overlays State
  const [clashEvent, setClashEvent] = useState<ComicClashEvent | null>(null);
  const [isClashPlaying, setIsClashPlaying] = useState(false);
  const [showFinalVictory, setShowFinalVictory] = useState(false);
  const [defeatedBannerHouse, setDefeatedBannerHouse] = useState<House | null>(null);
  const [isAwaitingDefeatBanner, setIsAwaitingDefeatBanner] = useState(false);
  const [isSpectatingAfterDefeat, setIsSpectatingAfterDefeat] = useState(false);
  const victoryDelayTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const defeatDelayTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const awaitingFinalFatalityEndRef = useRef(false);
  const pendingDefeatHouseRef = useRef<House | null>(null);
  const [comicAnimationsEnabled, setComicAnimationsEnabled] = useState(true);
  const comicAnimationsEnabledRef = useRef(comicAnimationsEnabled);
  comicAnimationsEnabledRef.current = comicAnimationsEnabled;
  const gameModeRef = useRef(gameMode);
  gameModeRef.current = gameMode;
  const humanHouseRef = useRef(humanHouse);
  humanHouseRef.current = humanHouse;
  const onlineMyHouseRef = useRef(onlineMyHouse);
  onlineMyHouseRef.current = onlineMyHouse;
  const [logoExpanded, setLogoExpanded] = useState(false);

  const clearFinalVictoryState = () => {
    if (victoryDelayTimerRef.current) {
      clearTimeout(victoryDelayTimerRef.current);
      victoryDelayTimerRef.current = null;
    }
    if (defeatDelayTimerRef.current) {
      clearTimeout(defeatDelayTimerRef.current);
      defeatDelayTimerRef.current = null;
    }
    awaitingFinalFatalityEndRef.current = false;
    pendingDefeatHouseRef.current = null;
    setShowFinalVictory(false);
    setDefeatedBannerHouse(null);
    setIsAwaitingDefeatBanner(false);
    setIsSpectatingAfterDefeat(false);
  };

  const scheduleFinalVictoryAfter2s = () => {
    if (victoryDelayTimerRef.current) {
      clearTimeout(victoryDelayTimerRef.current);
    }
    victoryDelayTimerRef.current = setTimeout(() => {
      victoryDelayTimerRef.current = null;
      if (gameStateRef.current.status === 'finished' && gameStateRef.current.winner) {
        setShowFinalVictory(true);
      }
    }, 2000);
  };

  const scheduleDefeatAfter2s = (house: House) => {
    if (defeatDelayTimerRef.current) {
      clearTimeout(defeatDelayTimerRef.current);
    }
    setIsAwaitingDefeatBanner(true);
    defeatDelayTimerRef.current = setTimeout(() => {
      defeatDelayTimerRef.current = null;
      setIsAwaitingDefeatBanner(false);
      setDefeatedBannerHouse(house);
    }, 2000);
  };

  const handlePostActionOutcomes = (
    prevState: GameState,
    nextState: GameState,
    triggeredClash: ComicClashEvent | null,
    isOnline: boolean
  ) => {
    const newlyDefeated = prevState.aliveHouses.filter((h) => !nextState.aliveHouses.includes(h));

    let defeatHouseToShow: House | null = null;
    if (isOnline) {
      if (newlyDefeated.includes(onlineMyHouseRef.current)) {
        defeatHouseToShow = onlineMyHouseRef.current;
      }
    } else if (gameModeRef.current === 'bot') {
      if (newlyDefeated.includes(humanHouseRef.current)) {
        defeatHouseToShow = humanHouseRef.current;
      }
    } else {
      // Local PVP (3-4 Casas): show Derrota Monumental when a house falls while the match continues
      if (nextState.status === 'playing' && newlyDefeated.length > 0) {
        defeatHouseToShow = newlyDefeated[0];
      }
    }

    if (defeatHouseToShow) {
      setIsAwaitingDefeatBanner(true);
      if (comicAnimationsEnabledRef.current && triggeredClash) {
        pendingDefeatHouseRef.current = defeatHouseToShow;
      } else {
        scheduleDefeatAfter2s(defeatHouseToShow);
      }
      return;
    }

    // Final Winner Only: display VICTORIA APLASTANTE exactly 2s after the last Fatality finishes!
    if (nextState.status === 'finished' && nextState.winner) {
      if (comicAnimationsEnabledRef.current && triggeredClash) {
        awaitingFinalFatalityEndRef.current = true;
      } else {
        scheduleFinalVictoryAfter2s();
      }
    }
  };

  useEffect(() => {
    return () => {
      if (victoryDelayTimerRef.current) clearTimeout(victoryDelayTimerRef.current);
      if (defeatDelayTimerRef.current) clearTimeout(defeatDelayTimerRef.current);
    };
  }, []);
  const cazadorMoveCounter = useRef(0);
  const bestiaMoveCounter = useRef(0);
  const exploradorMoveCounter = useRef(0);
  const giganteMoveCounter = useRef(0);
  const hechiceroMoveCounter = useRef(0);
  const nigromanteMoveCounter = useRef(0);

  const checkSovereignClash = (action: Action, prevState: GameState, nextState: GameState): ComicClashEvent | null => {
    if (
      action.type !== 'MovePiece' &&
      action.type !== 'PlacePiece' &&
      action.type !== 'ClimbStack' &&
      action.type !== 'DescendStack' &&
      action.type !== 'SwapPiece' &&
      action.type !== 'ExilePiece'
    ) {
      return null;
    }

    const destCoord =
      'to' in action && action.to
        ? action.to
        : action.type === 'ExilePiece' && prevState.pieces[action.targetPieceId]?.cellKey
        ? keyToCoord(prevState.pieces[action.targetPieceId]!.cellKey!)
        : null;
    if (!destCoord) return null;

    let actingPieceType: PieceType = 'SO';
    if ('pieceId' in action && prevState.pieces[action.pieceId]) {
      actingPieceType = prevState.pieces[action.pieceId]!.type;
    }

    // Turn-by-turn rotation for multi-move pieces:
    // 3-move pieces: 1 -> 2 -> 3 -> 1...
    // 4-move pieces (Nigromante): 1 -> 2 -> 3 -> 4 -> 1...
    let variation: 1 | 2 | 3 | 4 | undefined;
    if (actingPieceType === 'CZ') {
      cazadorMoveCounter.current += 1;
      variation = (((cazadorMoveCounter.current - 1) % 3) + 1) as 1 | 2 | 3;
    } else if (actingPieceType === 'BS') {
      bestiaMoveCounter.current += 1;
      variation = (((bestiaMoveCounter.current - 1) % 3) + 1) as 1 | 2 | 3;
    } else if (actingPieceType === 'EX') {
      exploradorMoveCounter.current += 1;
      variation = (((exploradorMoveCounter.current - 1) % 3) + 1) as 1 | 2 | 3;
    } else if (actingPieceType === 'GI') {
      giganteMoveCounter.current += 1;
      variation = (((giganteMoveCounter.current - 1) % 3) + 1) as 1 | 2 | 3;
    } else if (actingPieceType === 'HE') {
      hechiceroMoveCounter.current += 1;
      variation = (((hechiceroMoveCounter.current - 1) % 3) + 1) as 1 | 2 | 3;
    } else if (actingPieceType === 'NI') {
      nigromanteMoveCounter.current += 1;
      variation = (((nigromanteMoveCounter.current - 1) % 4) + 1) as 1 | 2 | 3 | 4;
    }

    const destPixel = hexToPixel(destCoord, HEX_SIZE);
    const fromCoord =
      'from' in action && action.from
        ? action.from
        : action.type === 'ExilePiece' && prevState.pieces[action.pieceId]?.cellKey
        ? keyToCoord(prevState.pieces[action.pieceId]!.cellKey!)
        : undefined;

    let moveDistance: number | undefined;
    if (fromCoord && destCoord) {
      moveDistance = Math.max(
        Math.abs(fromCoord.q - destCoord.q),
        Math.abs(fromCoord.r - destCoord.r),
        Math.abs((-fromCoord.q - fromCoord.r) - (-destCoord.q - destCoord.r))
      );
    }

    const stackAction =
      action.type === 'ClimbStack' ? 'climb' :
      action.type === 'DescendStack' ? 'descend' :
      undefined;

    // 2. Check all living Sovereigns on the board for enemy contact or siege
    const touchedEnemySovereigns: Array<{
      house: House;
      cellKey: CellKey;
      coord: AxialCoord;
      pixel: { x: number; y: number };
      siegeCount: number;
    }> = [];

    // The cells that were modified by this action:
    // In SwapPiece: both 'to' (Nigromante) and 'from' (swapped piece) received a piece!
    const destinationCoords: AxialCoord[] = [];
    if ('to' in action && action.to) destinationCoords.push(action.to);
    if (action.type === 'SwapPiece' && 'from' in action && action.from) destinationCoords.push(action.from);
    if (action.type === 'ExilePiece' && prevState.pieces[action.targetPieceId]?.cellKey) {
      destinationCoords.push(keyToCoord(prevState.pieces[action.targetPieceId]!.cellKey!));
    }

    // Authoritative check: any house that was alive in prevState and eliminated in nextState!
    const newlyDefeatedHouses = new Set<House>(
      prevState.aliveHouses.filter((h) => !nextState.aliveHouses.includes(h))
    );

    // Simply placing a piece from the hand tray (PlacePiece) should NOT pop up a combat clash animation
    // unless that placement actually completes a 6/6 Fatality!
    if (action.type === 'PlacePiece' && newlyDefeatedHouses.size === 0) {
      return null;
    }

    for (const p of Object.values(prevState.pieces)) {
      if (
        p.type === 'SO' &&
        prevState.aliveHouses.includes(p.house)
      ) {
        const nextP = nextState.pieces[p.id];
        const currentCellKey = nextP?.cellKey ?? p.cellKey;
        if (!currentCellKey) continue;

        const soCoord = keyToCoord(currentCellKey);
        const soNeighbors = getNeighbors(soCoord);
        const isDefeatedNow = newlyDefeatedHouses.has(p.house);

        // Check if any occupied neighbor (or the Sovereign's own hex, e.g. Gigante climbing onto it)
        // was a destination of this action, and contains a living enemy piece:
        const isTouchedByMove = destinationCoords.some((dest) => {
          const isSameCell = dest.q === soCoord.q && dest.r === soCoord.r;
          const isAdjacent = soNeighbors.some((nb) => nb.q === dest.q && nb.r === dest.r);
          if (!isAdjacent && !isSameCell) return false;
          const destKey = coordToKey(dest);
          const topPieceId = nextState.board[destKey]?.[nextState.board[destKey]!.length - 1];
          const topPiece = topPieceId ? nextState.pieces[topPieceId] : null;
          if (topPiece) {
            return topPiece.location !== 'ruin' && topPiece.house !== p.house;
          }
          return action.house !== p.house;
        });

        // Or was this Sovereign itself moved/swapped and now in contact with a living enemy?
        const isSovereignItselfMoved = destinationCoords.some((dest) => dest.q === soCoord.q && dest.r === soCoord.r);
        let occupiedCount = 0;
        let enemyNeighborCount = 0;
        for (const nb of soNeighbors) {
          const key = coordToKey(nb);
          const stack = nextState.board[key];
          if (stack && stack.length > 0) {
            occupiedCount++;
            const topId = stack[stack.length - 1];
            const topP = topId ? nextState.pieces[topId] : null;
            if (topP && topP.location !== 'ruin' && topP.house !== p.house) {
              enemyNeighborCount++;
            }
          }
        }
        const soStack = nextState.board[currentCellKey];
        const soTopId = soStack && soStack.length > 0 ? soStack[soStack.length - 1] : null;
        const soTopPiece = soTopId ? nextState.pieces[soTopId] : null;
        const hasEnemyOnTop = Boolean(soTopPiece && soTopPiece.location !== 'ruin' && soTopPiece.house !== p.house);
        const hasEnemyNeighbor = enemyNeighborCount > 0 || hasEnemyOnTop;

        const siegeCount = isDefeatedNow
          ? 6
          : hasEnemyNeighbor
          ? Math.max(1, occupiedCount)
          : 0;

        // Trigger action character sprites / Fatality ONLY when a living enemy touches a Sovereign
        // (or the Sovereign falls 6/6)!
        if (isDefeatedNow || isTouchedByMove || (isSovereignItselfMoved && hasEnemyNeighbor)) {
          touchedEnemySovereigns.push({
            house: p.house,
            cellKey: currentCellKey,
            coord: soCoord,
            pixel: hexToPixel(soCoord, HEX_SIZE),
            siegeCount: Math.max(1, siegeCount),
          });
        }
      }
    }

    if (touchedEnemySovereigns.length > 0) {
      const maxSiege = Math.max(...touchedEnemySovereigns.map((s) => s.siegeCount));
      const isFatal = maxSiege >= 6 || newlyDefeatedHouses.size > 0;
      if (isFatal) {
        sounds.playHouseFell();
      } else if (maxSiege === 5) {
        sounds.playCriticalAlert();
        if (actingPieceType === 'CZ') sounds.playSwordSlash();
        else if (actingPieceType === 'EX') sounds.playWindCyclone();
        else if (actingPieceType === 'BS') sounds.playBeastClaw();
        else if (actingPieceType === 'GI') sounds.playGiantStomp();
        else if (actingPieceType === 'HE') sounds.playMystic();
        else sounds.playSlide();
      } else {
        if (actingPieceType === 'CZ') sounds.playSwordSlash();
        else if (actingPieceType === 'EX') sounds.playWindCyclone();
        else if (actingPieceType === 'BS') sounds.playBeastClaw();
        else if (actingPieceType === 'GI') sounds.playGiantStomp();
        else if (actingPieceType === 'HE') sounds.playMystic();
        else sounds.playSlide();
      }

      const firstTarget = touchedEnemySovereigns[0];
      const dyingTarget =
        touchedEnemySovereigns.find((s) => newlyDefeatedHouses.has(s.house) || s.siegeCount >= 6) ??
        firstTarget;

      return {
        id: `${Date.now()}-${destCoord.q},${destCoord.r}`,
        attackerType: actingPieceType,
        attackerHouse: action.house,
        targetHouse: dyingTarget.house,
        fromPixel: ('from' in action && action.from) ? hexToPixel(action.from, HEX_SIZE) : undefined,
        toPixel: destPixel,
        sovereignPixel: isFatal ? dyingTarget.pixel : (touchedEnemySovereigns.length === 1 ? firstTarget.pixel : undefined),
        siegeCount: isFatal ? 6 : maxSiege,
        isFatal,
        moveDistance,
        variation,
        stackAction,
        besiegedSovereigns: touchedEnemySovereigns.map((s) => ({
          house: s.house,
          cellKey: s.cellKey,
          siegeCount: s.siegeCount,
        })),
      };
    }

    // Non-Sovereign moves move only the board pieces cleanly (no action character sprite popup)
    return null;
  };

  const isOnlineSession = onlineStatus === 'hosting' || onlineStatus === 'connected';

  // Initialize Multiplayer Manager
  useEffect(() => {
    const manager = new OnlineMultiplayerManager({
      onStateSync: (syncedState, assignedHouse, roomHouses) => {
        setGameState(syncedState);
        setSelectedPiece(null);
        setClashEvent(null);
        setIsClashPlaying(false);
        clearFinalVictoryState();
        if (assignedHouse) {
          setOnlineMyHouse(assignedHouse);
          setHumanHouse(assignedHouse);
        }
        if (roomHouses) {
          setNumHouses(roomHouses);
        }
        sounds.playTurnChime();
      },
      onRemoteAction: (action, nextState, remoteLastMove) => {
        const prevStateSnapshot = gameStateRef.current;
        // Sound feedback
        const remotePiece = 'pieceId' in action ? prevStateSnapshot.pieces[action.pieceId] : null;
        const remoteType = remotePiece?.type;

        if (action.type === 'PlacePiece') {
          sounds.playPlaceTile();
        } else if (action.type === 'MovePiece') {
          if (action.moveKind === 'cz' || action.moveKind === 'bs') {
            sounds.playJump();
          } else if (remoteType === 'GI') {
            sounds.playGiantStomp();
          } else if (remoteType === 'EX') {
            sounds.playWindCyclone();
          } else if (remoteType === 'HE' || remoteType === 'NI') {
            sounds.playMystic();
          } else {
            sounds.playSlide();
          }
        } else if (action.type === 'ClimbStack' || action.type === 'DescendStack') {
          sounds.playGiantStomp();
        } else if (action.type === 'SwapPiece' || action.type === 'ExilePiece') {
          sounds.playMystic();
        } else if (action.type === 'Pass') {
          sounds.playTurnChime();
        }
        setGameState(nextState);
        setSelectedPiece(null);
        if (remoteLastMove) {
          setLastMove(remoteLastMove);
        }
        let triggeredClash: ComicClashEvent | null = null;
        if (comicAnimationsEnabledRef.current) {
          triggeredClash = checkSovereignClash(action, prevStateSnapshot, nextState);
          if (triggeredClash) {
            setClashEvent(triggeredClash);
            setIsClashPlaying(true);
          }
        }
        handlePostActionOutcomes(prevStateSnapshot, nextState, triggeredClash, true);
      },
      onPlayerConnected: (player) => {
        setConnectedPlayers((prev) => {
          if (prev.some((p) => p.peerId === player.peerId)) return prev;
          return [...prev, player];
        });
        sounds.playTurnChime();
      },
      onPlayerDisconnected: (house) => {
        setConnectedPlayers((prev) => prev.filter((p) => p.house !== house));
      },
      onError: (err) => {
        setOnlineErrorMessage(err);
      },
      onStatusChange: (status) => {
        setOnlineStatus(status);
        if (status === 'hosting' || status === 'connected') {
          setOnlineErrorMessage(null);
        }
      },
    });

    multiplayerManagerRef.current = manager;

    // Check URL parameters for ?room=...
    const urlParams = new URLSearchParams(window.location.search);
    const roomParam = urlParams.get('room');
    if (roomParam) {
      setIsOnlineModalOpen(true);
      setOnlineRole('guest');
      manager
        .joinRoom(roomParam)
        .then(() => {
          setOnlineRoomId(roomParam);
        })
        .catch((e) => {
          setOnlineErrorMessage(`No se pudo conectar a la sala ${roomParam}: ${e.message || e}`);
        });
    }

    return () => {
      manager.disconnect();
    };
  }, []);

  const handleHostOnlineRoom = async (hostHouse: House, housesCount: 2 | 3 | 4) => {
    if (!multiplayerManagerRef.current) return;
    setOnlineErrorMessage(null);
    setOnlineRole('host');
    setOnlineMyHouse(hostHouse);
    setHumanHouse(hostHouse);
    setNumHouses(housesCount);

    // Build active houses including the host's chosen house
    const otherHouses = HOUSES.filter((h) => h !== hostHouse);
    const activeHouses = [hostHouse, ...otherHouses.slice(0, housesCount - 1)];

    const freshState = initGame({
      seed: Date.now(),
      houses: activeHouses,
      startingHouseIndex: 0,
      randomStart: false,
    });
    setGameState(freshState);
    setSelectedPiece(null);
    setLastMove(null);

    try {
      const id = await multiplayerManagerRef.current.hostRoom(hostHouse, housesCount, freshState);
      setOnlineRoomId(id);
    } catch (err: any) {
      setOnlineErrorMessage(`Error al crear sala: ${err.message || err}`);
    }
  };

  const handleJoinOnlineRoom = async (targetRoomId: string) => {
    if (!multiplayerManagerRef.current) return;
    setOnlineErrorMessage(null);
    setOnlineRole('guest');
    try {
      await multiplayerManagerRef.current.joinRoom(targetRoomId);
      setOnlineRoomId(targetRoomId);
    } catch (err: any) {
      setOnlineErrorMessage(`Error al unirse a la sala: ${err.message || err}`);
    }
  };

  const handleDisconnectOnline = () => {
    multiplayerManagerRef.current?.disconnect();
    setOnlineRoomId('');
    setConnectedPlayers([]);
    setOnlineStatus('disconnected');
    setOnlineErrorMessage(null);
    if (window.history.replaceState) {
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  };

  // Close dropdown menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsMenuOpen(false);
      }
    };
    if (isMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isMenuOpen]);

  // Active houses array based on player count
  const activeHouses = useMemo(() => {
    return HOUSES.slice(0, numHouses);
  }, [numHouses]);

  const [gameState, setGameState] = useState<GameState>(() =>
    initGame({ seed: 1001, houses: activeHouses, randomStart: true })
  );
  const gameStateRef = useRef(gameState);
  gameStateRef.current = gameState;

  // Automatically unlock Fatalities in the 24/24 Grimoire whenever a real 6/6 Fatality executes
  useEffect(() => {
    if (!clashEvent?.isFatal || !clashEvent.attackerType || !clashEvent.targetHouse) return;
    const { progress, isNew, entry } = unlockFatality(clashEvent.attackerType, clashEvent.targetHouse);
    setPlayerProgress(progress);
    if (isNew && entry) {
      lastUnlockedFatalityRef.current = entry;
    }
  }, [clashEvent?.id]);

  // Record match outcome & Tactical Summary once per match when Victory or Defeat triggers
  useEffect(() => {
    const matchKey = `${gameState.id}-${gameState.status}-${defeatedBannerHouse ?? 'none'}`;
    if (showFinalVictory && gameState.status === 'finished' && gameState.winner) {
      if (recordedMatchIdRef.current === `${gameState.id}-win`) return;
      recordedMatchIdRef.current = `${gameState.id}-win`;
      const focusHouse = gameMode === 'bot' ? humanHouse : gameState.winner;
      const didWin = gameState.winner === focusHouse;
      const { progress, summary } = computeAndRecordMatchOutcome(
        gameState,
        focusHouse,
        didWin,
        lastUnlockedFatalityRef.current
      );
      setPlayerProgress(progress);
      setMatchSummary(summary);
      lastUnlockedFatalityRef.current = null;
    } else if (defeatedBannerHouse && !showFinalVictory) {
      if (recordedMatchIdRef.current === matchKey) return;
      recordedMatchIdRef.current = matchKey;
      const { progress, summary } = computeAndRecordMatchOutcome(
        gameState,
        defeatedBannerHouse,
        false,
        lastUnlockedFatalityRef.current
      );
      setPlayerProgress(progress);
      setMatchSummary(summary);
    }
  }, [showFinalVictory, defeatedBannerHouse, gameState.status, gameState.winner, gameState.id]);
  const [selectedPiece, setSelectedPiece] = useState<Piece | null>(null);
  const isBotThinking = useRef(false);

  const currentHouse: House = (gameState.aliveHouses[gameState.currentHouseIndex] ?? gameState.winner ?? 'red') as House;
  const isCurrentPlayerBot = gameMode === 'bot' && currentHouse !== humanHouse;
  const hasPiecesOnBoard = Object.values(gameState.pieces).some((p) => p.location === 'board');
  const showCollapsedLogo = (hasPiecesOnBoard || gameState.turn > 1 || gameState.phase === 'play') && !logoExpanded;

  // Calculate legal actions for current house
  const legalMoveResult = useMemo(() => {
    if (gameState.status === 'finished') return { actions: [], canPass: false };
    return getLegalMoves(gameState, currentHouse);
  }, [gameState, currentHouse]);

  const handleSelectPiece = (piece: Piece | null) => {
    if (isCurrentPlayerBot) return; // Prevent human selection during bot turn
    if (isOnlineSession && currentHouse !== onlineMyHouse) return; // In online mode, only select on your turn
    setSelectedPiece(piece);
  };

  const handleExecuteAction = (action: Action) => {
    if (isOnlineSession && currentHouse !== onlineMyHouse) return; // In online mode, only act on your turn

    const res = applyAction(gameState, action);
    if (res.success) {
      // Sound feedback based on action type
      const actingPiece = 'pieceId' in action ? gameState.pieces[action.pieceId] : null;
      const actingType = actingPiece?.type;

      if (action.type === 'PlacePiece') {
        sounds.playPlaceTile();
      } else if (action.type === 'MovePiece') {
        if (action.moveKind === 'cz' || action.moveKind === 'bs') {
          sounds.playJump();
        } else if (actingType === 'GI') {
          sounds.playGiantStomp();
        } else if (actingType === 'EX') {
          sounds.playWindCyclone();
        } else if (actingType === 'HE' || actingType === 'NI') {
          sounds.playMystic();
        } else {
          sounds.playSlide();
        }
      } else if (action.type === 'ClimbStack' || action.type === 'DescendStack') {
        sounds.playGiantStomp();
      } else if (action.type === 'SwapPiece' || action.type === 'ExilePiece') {
        sounds.playMystic();
      } else if (action.type === 'Pass') {
        sounds.playTurnChime();
      }

      // Check if house was defeated in this action
      const hasDefeatEvent = res.events.some((e) => e.type === 'HouseDefeated');
      if (hasDefeatEvent) {
        sounds.playHouseFell();
      }

      // Check if setup completed in this action
      const hasSetupCompleted = res.events.some((e) => e.type === 'SetupCompleted');
      if (hasSetupCompleted) {
        sounds.playTurnChime();
      }

      // Track last move for trajectory visualization
      let newLastMove: LastMoveInfo | null = null;
      if ('to' in action) {
        newLastMove = {
          action,
          from: 'from' in action ? action.from : null,
          to: action.to,
          house: action.house,
        };
        setLastMove(newLastMove);
      } else {
        setLastMove(null);
      }

      setGameState(res.state);
      setSelectedPiece(null);

      // Check for Sovereign Clash / Fatality Animation (ONLY when a piece touches a Sovereign!)
      // Never wipe an already-playing animation when a subsequent non-clash move occurs.
      let triggeredClash: ComicClashEvent | null = null;
      if (comicAnimationsEnabled) {
        triggeredClash = checkSovereignClash(action, gameState, res.state);
        if (triggeredClash) {
          setClashEvent(triggeredClash);
          setIsClashPlaying(true);
        }
      }

      // Schedule DERROTA MONUMENTAL or VICTORIA APLASTANTE exactly 2s after the Fatality ends!
      handlePostActionOutcomes(gameState, res.state, triggeredClash, isOnlineSession);

      // Broadcast action to online peers
      if (isOnlineSession) {
        multiplayerManagerRef.current?.sendAction(action, res.state, newLastMove);
      }
    }
  };

  const handlePass = () => {
    const passAction: Action = { type: 'Pass', house: currentHouse };
    handleExecuteAction(passAction);
  };

  const handleRestart = (housesCount: 2 | 3 | 4 = numHouses, chosenStartingHouse?: House) => {
    // Build active houses including the chosen one:
    let houses: House[];
    if (chosenStartingHouse) {
      const others = HOUSES.filter((h) => h !== chosenStartingHouse);
      houses = [chosenStartingHouse, ...others.slice(0, housesCount - 1)];
    } else {
      houses = [...HOUSES.slice(0, housesCount)];
    }

    const startingHouseIndex = 0; // The chosen player house starts
    const newState = initGame({
      seed: Date.now(),
      houses,
      startingHouseIndex,
      randomStart: false,
    });
    setGameState(newState);
    setSelectedPiece(null);
    setLastMove(null);
    setClashEvent(null);
    setIsClashPlaying(false);
    clearFinalVictoryState();
    isBotThinking.current = false;

    if (isOnlineSession && onlineRole === 'host') {
      multiplayerManagerRef.current?.sendRestart(newState);
    }
  };

  // Bot Turn Automation with natural turn delay (pauses during clash/fatality animations and Derrota Monumental modal)
  useEffect(() => {
    if (
      gameState.status !== 'playing' ||
      !isCurrentPlayerBot ||
      isClashPlaying ||
      isAwaitingDefeatBanner ||
      defeatedBannerHouse !== null
    ) {
      return;
    }
    if (isBotThinking.current) return;

    isBotThinking.current = true;
    const timer = setTimeout(() => {
      const botAction = getBotAction(gameState, currentHouse, botDifficulty, Date.now());
      if (botAction) {
        handleExecuteAction(botAction);
      } else {
        handlePass();
      }
      isBotThinking.current = false;
    }, 550);

    return () => {
      clearTimeout(timer);
      isBotThinking.current = false;
    };
  }, [gameState, isCurrentPlayerBot, currentHouse, botDifficulty, isClashPlaying, isAwaitingDefeatBanner, defeatedBannerHouse]);

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-slate-950 select-none">
      {/* Main Board View */}
      <div className="relative flex-1 h-full">
        {/* Top Floating Controls Bar */}
        <header className="absolute top-4 left-6 right-6 z-20 flex items-center justify-between pointer-events-none">
          {/* Top Left Title Header */}
          <div className="flex items-center gap-3">
            <div
              onClick={() => setLogoExpanded(!logoExpanded)}
              className="pointer-events-auto flex items-center transition-all duration-300 cursor-pointer select-none group"
              title={showCollapsedLogo ? 'Savage Gods — Clic para ver logo completo' : 'Savage Gods'}
            >
              {showCollapsedLogo ? (
                <img
                  src="/assets/savage_gods_v_flame.png"
                  alt="Savage Gods"
                  className="h-16 sm:h-20 w-auto object-contain filter drop-shadow-[0_4px_16px_rgba(0,0,0,0.85)] drop-shadow-[0_2px_18px_rgba(245,158,11,0.45)] transition-transform duration-300 group-hover:scale-105 active:scale-95"
                />
              ) : (
                <img
                  src="/assets/savage_gods_logo.png"
                  alt="Savage Gods"
                  className="h-24 sm:h-28 md:h-32 w-auto object-contain filter drop-shadow-[0_6px_20px_rgba(0,0,0,0.9)] drop-shadow-[0_2px_22px_rgba(245,158,11,0.35)] transition-transform duration-300 group-hover:scale-105 active:scale-95"
                />
              )}
            </div>

            {/* Online Status Pill */}
            {isOnlineSession && (
              <button
                onClick={() => setIsOnlineModalOpen(true)}
                className="pointer-events-auto flex items-center gap-2 px-3 py-2 rounded-2xl bg-slate-900/90 backdrop-blur border border-cyan-500/60 hover:border-cyan-400 text-xs font-bold shadow-2xl transition-all cursor-pointer"
                title="Ver detalles de la sala online o copiar link de invitación"
              >
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-cyan-300 font-mono text-[11px]">{onlineRoomId}</span>
                <span className="text-slate-500">•</span>
                <span className="text-slate-200">
                  Tu Casa: <span className="uppercase text-amber-300 font-bold">{onlineMyHouse}</span>
                </span>
                <span className={`text-[10px] px-2 py-0.5 rounded font-bold uppercase ${
                  currentHouse === onlineMyHouse ? 'bg-emerald-950 text-emerald-300 border border-emerald-600' : 'bg-slate-800 text-slate-400'
                }`}>
                  {currentHouse === onlineMyHouse ? '¡Tu Turno!' : `Turno ${currentHouse}`}
                </span>
              </button>
            )}
          </div>

          {/* Top Right Quick Menu Trigger */}
          <div className="pointer-events-auto relative flex items-center gap-2" ref={menuRef}>
            {legalMoveResult.canPass && gameState.status === 'playing' && !isCurrentPlayerBot && (!isOnlineSession || currentHouse === onlineMyHouse) && (
              <button
                onClick={handlePass}
                className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs uppercase tracking-wider shadow-lg transition-transform active:scale-95 animate-pulse"
              >
                Sin Jugada Legal (Pasar)
              </button>
            )}

            <button
              onClick={() => setIsMenuOpen((prev) => !prev)}
              className={`px-3.5 py-2 rounded-xl bg-slate-900/90 hover:bg-slate-800 border transition-all duration-200 text-xs font-bold flex items-center gap-2 shadow-xl ${
                isMenuOpen
                  ? 'border-indigo-500 text-white shadow-indigo-950/50 ring-2 ring-indigo-500/30'
                  : 'border-slate-700 text-slate-200 hover:text-white'
              }`}
            >
              <span>⚙️ Menú</span>
              <span className={`text-[10px] text-slate-400 transition-transform duration-200 ${isMenuOpen ? 'rotate-180' : ''}`}>
                ▼
              </span>
            </button>

            {/* Dropdown Panel */}
            {isMenuOpen && (
              <div className="absolute right-0 top-full mt-2 w-60 bg-slate-900/95 backdrop-blur-2xl border border-slate-700/80 rounded-2xl p-2 shadow-2xl z-50 flex flex-col gap-1 animate-fade-in">
                {/* Online Multiplayer Lobby Button */}
                <button
                  onClick={() => {
                    setIsOnlineModalOpen(true);
                    setIsMenuOpen(false);
                  }}
                  className="w-full px-3 py-2.5 rounded-xl hover:bg-indigo-950/50 text-left text-xs font-bold text-cyan-300 flex items-center justify-between transition-colors border border-cyan-500/20"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="text-base">🌐</span>
                    <div className="flex flex-col">
                      <span>Partida Online</span>
                      <span className="text-[10px] text-slate-400 font-normal">
                        {isOnlineSession ? 'Sala activa (ver enlace)' : 'Invitar a jugar con link'}
                      </span>
                    </div>
                  </div>
                  {isOnlineSession && (
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                  )}
                </button>

                <div className="my-0.5 border-t border-slate-800/80" />

                <button
                  onClick={() => {
                    setIsDailyOpen(true);
                    setIsMenuOpen(false);
                  }}
                  className="w-full px-3 py-2.5 rounded-xl hover:bg-emerald-950/50 text-left text-xs font-bold text-emerald-300 flex items-center justify-between transition-colors"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="text-base">🔥</span>
                    <div className="flex flex-col">
                      <span>Reto Diario 6/6</span>
                      <span className="text-[10px] text-slate-400 font-normal">
                        Racha: {playerProgress.dailyStreak} días
                      </span>
                    </div>
                  </div>
                  {!isTodayDailySolved(playerProgress) && (
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                  )}
                </button>

                <button
                  onClick={() => {
                    setIsGrimoireOpen(true);
                    setIsMenuOpen(false);
                  }}
                  className="w-full px-3 py-2.5 rounded-xl hover:bg-orange-950/50 text-left text-xs font-bold text-orange-200 flex items-center justify-between transition-colors"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="text-base">🏆</span>
                    <div className="flex flex-col">
                      <span>Grimorio & Maestría</span>
                      <span className="text-[10px] text-slate-400 font-normal">
                        {playerProgress.unlockedFatalities.length}/24 Fatalities reveladas
                      </span>
                    </div>
                  </div>
                </button>

                <button
                  onClick={() => {
                    setIsOracleTutorialOpen(true);
                    setIsMenuOpen(false);
                  }}
                  className="w-full px-3 py-2.5 rounded-xl hover:bg-purple-950/50 text-left text-xs font-bold text-purple-200 flex items-center gap-2.5 transition-colors"
                >
                  <span className="text-base">✨</span>
                  <div className="flex flex-col">
                    <span>Tutorial del Oráculo</span>
                    <span className="text-[10px] text-slate-400 font-normal">Guía interactiva y 7 guerreros</span>
                  </div>
                </button>

                <button
                  onClick={() => {
                    setIsManualOpen(true);
                    setIsMenuOpen(false);
                  }}
                  className="w-full px-3 py-2 rounded-xl hover:bg-slate-800/80 text-left text-xs font-bold text-amber-300 flex items-center gap-2.5 transition-colors"
                >
                  <span className="text-base">📜</span>
                  <div className="flex flex-col">
                    <span>Manual Oficial</span>
                    <span className="text-[10px] text-slate-400 font-normal">PDF Ilustrado · AMA Studios</span>
                  </div>
                </button>

                <button
                  onClick={() => {
                    setIsSetupOpen(true);
                    setIsMenuOpen(false);
                  }}
                  className="w-full px-3 py-2 rounded-xl hover:bg-slate-800/80 text-left text-xs font-semibold text-slate-200 flex items-center gap-2.5 transition-colors"
                >
                  <span className="text-base">🏠</span>
                  <div className="flex flex-col">
                    <span>Volver al Menú Inicial</span>
                    <span className="text-[10px] text-slate-400 font-normal">Casas, modo y dificultad</span>
                  </div>
                </button>

                <button
                  onClick={() => {
                    const muted = sounds.toggleMute();
                    setIsMuted(muted);
                  }}
                  className="w-full px-3 py-2 rounded-xl hover:bg-slate-800/80 text-left text-xs font-semibold text-slate-200 flex items-center justify-between transition-colors"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="text-base">{isMuted ? '🔇' : '🔊'}</span>
                    <div className="flex flex-col">
                      <span>Efectos de Sonido</span>
                      <span className="text-[10px] text-slate-400 font-normal">Web Audio procedural</span>
                    </div>
                  </div>
                  <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${isMuted ? 'bg-rose-950 text-rose-400' : 'bg-emerald-950 text-emerald-400'}`}>
                    {isMuted ? 'OFF' : 'ON'}
                  </span>
                </button>

                {/* Comic Clash Animations Toggle */}
                <button
                  onClick={() =>
                    setComicAnimationsEnabled((prev) => {
                      const next = !prev;
                      if (!next) {
                        setIsClashPlaying(false);
                        setClashEvent(null);
                      }
                      return next;
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl hover:bg-slate-800/80 text-left text-xs font-semibold text-slate-200 flex items-center justify-between transition-colors"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="text-base">{comicAnimationsEnabled ? '💥' : '⚪'}</span>
                    <div className="flex flex-col">
                      <span>Animaciones Cómic</span>
                      <span className="text-[10px] text-slate-400 font-normal">
                        {comicAnimationsEnabled ? 'Garras, tajos y pisotón activos' : 'Modo minimalista'}
                      </span>
                    </div>
                  </div>
                  <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${comicAnimationsEnabled ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40' : 'bg-slate-800 text-slate-400'}`}>
                    {comicAnimationsEnabled ? 'ON' : 'OFF'}
                  </span>
                </button>

                <div className="my-1 border-t border-slate-800/80" />

                <button
                  onClick={() => {
                    handleRestart();
                    setIsMenuOpen(false);
                  }}
                  className="w-full px-3 py-2 rounded-xl hover:bg-rose-950/40 text-left text-xs font-bold text-rose-400 flex items-center gap-2.5 transition-colors"
                >
                  <span className="text-base">🔄</span>
                  <div className="flex flex-col">
                    <span>Reiniciar Partida</span>
                    <span className="text-[10px] text-slate-500 font-normal">Nueva casa inicial al azar</span>
                  </div>
                </button>
              </div>
            )}
          </div>
        </header>

        {/* Board Component */}
        <HexBoard
          state={gameState}
          legalActions={legalMoveResult.actions}
          selectedPiece={selectedPiece}
          lastMove={lastMove}
          clashEvent={clashEvent}
          comicAnimationsEnabled={comicAnimationsEnabled}
          onSelectPiece={handleSelectPiece}
          onExecuteAction={handleExecuteAction}
          onClashAnimationEnd={() => {
            setIsClashPlaying(false);
            setClashEvent(null);
            if (pendingDefeatHouseRef.current) {
              const fallenHouse = pendingDefeatHouseRef.current;
              pendingDefeatHouseRef.current = null;
              scheduleDefeatAfter2s(fallenHouse);
              return;
            }
            if (
              awaitingFinalFatalityEndRef.current &&
              gameStateRef.current.status === 'finished' &&
              gameStateRef.current.winner
            ) {
              awaitingFinalFatalityEndRef.current = false;
              scheduleFinalVictoryAfter2s();
            }
          }}
        />

        {/* Bot Thinking Banner Indicator */}
        {isCurrentPlayerBot && gameState.status === 'playing' && (
          <div className="absolute bottom-6 left-6 z-20 flex items-center gap-2.5 bg-slate-900/95 border border-indigo-500/50 rounded-xl px-4 py-2.5 shadow-2xl animate-pulse">
            <span className="w-2.5 h-2.5 rounded-full bg-indigo-400 animate-ping" />
            <span className="text-xs font-bold text-slate-200">
              🤖 Pensando jugada para <span className="uppercase text-indigo-400">Casa {currentHouse}</span>...
            </span>
          </div>
        )}

        {/* Online Waiting for Rival Turn Indicator */}
        {isOnlineSession && currentHouse !== onlineMyHouse && gameState.status === 'playing' && (
          <div className="absolute bottom-6 left-6 z-20 flex items-center gap-2.5 bg-slate-900/95 border border-cyan-500/50 rounded-xl px-4 py-2.5 shadow-2xl animate-pulse">
            <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-ping" />
            <span className="text-xs font-bold text-slate-200">
              ⏳ Esperando la jugada de tu rival (<span className="uppercase text-cyan-400">Casa {currentHouse}</span>)...
            </span>
          </div>
        )}

        {/* Spectator Mode Pill (when defeated player chose "Seguir mirando partida" in Bot/Online match) */}
        {isSpectatingAfterDefeat &&
          gameState.status === 'playing' &&
          !defeatedBannerHouse &&
          (gameMode === 'bot' || isOnlineSession) && (
            <div className="fixed top-4 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 pointer-events-auto animate-fade-in">
              <div className="px-3.5 py-2 rounded-xl bg-slate-950/90 border border-slate-700/80 text-slate-300 font-bold text-xs shadow-xl flex items-center gap-2">
                <span>👁️</span>
                <span>Mirando partida</span>
              </div>
              <button
                onClick={() => {
                  if (isOnlineSession && onlineRole === 'guest') {
                    clearFinalVictoryState();
                    setIsSetupOpen(true);
                  } else {
                    handleRestart();
                  }
                }}
                className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs shadow-xl transition-transform active:scale-95"
              >
                ⚔️ Comenzar nueva partida
              </button>
            </div>
          )}

        {/* Defeat Overlay — DERROTA MONUMENTAL (appears 2s after the Fatality ends) */}
        {defeatedBannerHouse && !showFinalVictory && (
          <DefeatOverlay
            defeatedHouse={defeatedBannerHouse}
            isMatchFinished={gameState.status === 'finished'}
            summary={matchSummary}
            onContinueWatching={() => {
              setDefeatedBannerHouse(null);
              setIsSpectatingAfterDefeat(true);
            }}
            onStartNewGame={() => {
              setMatchSummary(null);
              if (isOnlineSession && onlineRole === 'guest') {
                clearFinalVictoryState();
                setIsSetupOpen(true);
              } else {
                handleRestart();
              }
            }}
          />
        )}

        {/* Final Winner Overlay — VICTORIA APLASTANTE (appears 2s after the final Fatality ends) */}
        {showFinalVictory && gameState.status === 'finished' && gameState.winner && (
          <FinalVictoryOverlay
            winner={gameState.winner}
            summary={matchSummary}
            unlockedFatalitiesCount={playerProgress.unlockedFatalities.length}
            onOpenGrimoire={() => setIsGrimoireOpen(true)}
            onPlayAgain={() => {
              setMatchSummary(null);
              handleRestart();
            }}
            onBackToMenu={() => {
              setMatchSummary(null);
              clearFinalVictoryState();
              setIsSetupOpen(true);
            }}
          />
        )}
      </div>

      {/* Floating Bottom Active Hand Tray & Action Bar */}
      <div className="absolute bottom-5 left-1/2 -translate-x-1/2 z-20 max-w-3xl w-[95vw] pointer-events-auto">
        <HandTray
          house={currentHouse}
          pieces={Object.values(gameState.pieces)}
          isActive={gameState.status === 'playing' && !isCurrentPlayerBot && (!isOnlineSession || onlineMyHouse === currentHouse)}
          selectedPiece={selectedPiece}
          onSelectPiece={handleSelectPiece}
          ownTurn={gameState.ownTurns[currentHouse] ?? 0}
          hasSovereignOnBoard={
            Object.values(gameState.pieces).some(
              (p) => p.house === currentHouse && p.type === 'SO' && p.location === 'board'
            )
          }
          phase={gameState.phase}
          setupCount={gameState.setupCount[currentHouse] ?? 0}
        />
      </div>

      {/* Savage Gods Full Logo & Incandescent V Flame Loading Screen */}
      {isLoadingApp && (
        <LoadingScreen onLoaded={() => setIsLoadingApp(false)} minDurationMs={2600} />
      )}

      {/* Initial Start Screen / Comic Setup Screen */}
      {(!hasStartedGame || isSetupOpen) && (
        <ComicStartScreen
          numHouses={numHouses}
          setNumHouses={setNumHouses}
          gameMode={gameMode}
          setGameMode={setGameMode}
          humanHouse={humanHouse}
          setHumanHouse={setHumanHouse}
          botDifficulty={botDifficulty}
          setBotDifficulty={setBotDifficulty}
          isInitialScreen={!hasStartedGame}
          onClose={() => setIsSetupOpen(false)}
          onStartGame={(chosenHouse) => {
            handleRestart(numHouses, chosenHouse || humanHouse);
            setHasStartedGame(true);
            setIsSetupOpen(false);
            try {
              if (localStorage.getItem('sg_oracle_tutorial_seen') !== 'true') {
                setIsOracleTutorialOpen(true);
              }
            } catch {}
          }}
          onOpenOnlineModal={() => setIsOnlineModalOpen(true)}
          onOpenManual={() => setIsManualOpen(true)}
          onOpenTutorial={() => setIsOracleTutorialOpen(true)}
          onOpenGrimoire={() => setIsGrimoireOpen(true)}
          onOpenDaily={() => setIsDailyOpen(true)}
          unlockedFatalitiesCount={playerProgress.unlockedFatalities.length}
          dailySolvedToday={isTodayDailySolved(playerProgress)}
        />
      )}

      {/* Oracle of the Ruins — Visual-Novel Narrative Tutorial */}
      <OracleTutorialModal
        isOpen={isOracleTutorialOpen}
        onClose={(dontShowAgain) => {
          setIsOracleTutorialOpen(false);
          setPlayerProgress(grantOracleSeal());
          if (dontShowAgain) {
            try { localStorage.setItem('sg_oracle_tutorial_seen', 'true'); } catch {}
          }
        }}
        onOpenPdfManual={() => setIsManualOpen(true)}
      />

      {/* 24 Fatalities Grimoire & House Mastery Profile */}
      <GrimoireModal
        isOpen={isGrimoireOpen}
        onClose={() => setIsGrimoireOpen(false)}
        progress={playerProgress}
        onOpenDaily={() => setIsDailyOpen(true)}
        onProgressImported={(next) => setPlayerProgress(next)}
      />

      {/* Daily Tactical 6/6 Puzzle */}
      <DailyChallengeModal
        isOpen={isDailyOpen}
        onClose={() => setIsDailyOpen(false)}
        progress={playerProgress}
        onSolveDaily={() => {
          const { progress } = recordDailySolved(humanHouse);
          setPlayerProgress(progress);
        }}
      />

      {/* Manual Modal */}
      <ManualModal isOpen={isManualOpen} onClose={() => setIsManualOpen(false)} />

      {/* Online Multiplayer Lobby Modal */}
      <OnlineLobbyModal
        isOpen={isOnlineModalOpen}
        onClose={() => setIsOnlineModalOpen(false)}
        status={onlineStatus}
        role={onlineRole}
        myHouse={onlineMyHouse}
        roomId={onlineRoomId}
        numHouses={numHouses}
        connectedPlayers={connectedPlayers}
        errorMessage={onlineErrorMessage}
        onHostRoom={handleHostOnlineRoom}
        onJoinRoom={handleJoinOnlineRoom}
        onDisconnect={handleDisconnectOnline}
      />
    </div>
  );
};

export default App;
