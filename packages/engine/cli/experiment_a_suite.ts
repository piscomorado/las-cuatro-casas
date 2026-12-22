import { initGame, applyAction } from '../src/engine.js';
import { getLegalMoves } from '../src/getLegalMoves.js';
import { getBotAction, BotDifficulty, scoreAction } from '../src/ai/bot.js';
import { PRNG } from '../src/rng.js';
import { House, Action, GameState, AxialCoord, PieceType } from '../src/types.js';
import { getNeighbors, coordToKey, keyToCoord } from '../src/coords.js';

function freeNb(state: GameState, cell: AxialCoord): number {
  let free = 0;
  for (const nb of getNeighbors(cell)) {
    if ((state.board[coordToKey(nb)]?.length ?? 0) === 0) free++;
  }
  return free;
}

function getSovereignContext(state: GameState) {
  const sovereigns: { house: House; coord: AxialCoord }[] = [];
  const freeNeighbors: Record<House, number> = { red: 6, blue: 6, green: 6, amber: 6 };
  for (const h of state.aliveHouses) {
    const so = Object.values(state.pieces).find(
      (p) => p.house === h && p.type === 'SO' && p.location === 'board' && p.cellKey
    );
    if (so && so.cellKey) {
      const coord = keyToCoord(so.cellKey);
      sovereigns.push({ house: h, coord });
      freeNeighbors[h] = freeNb(state, coord);
    }
  }
  return { sovereigns, freeNeighbors };
}

function pickFilteredSmartAction(
  state: GameState,
  house: House,
  rng: PRNG,
  options: {
    noise?: number;
    sampleSize?: number;
    koLastSwapKey?: string | null;
    forbidSeat1CenterSO?: boolean;
    isSeat1?: boolean;
  } = {}
): Action | null {
  const legal = getLegalMoves(state, house);
  if (legal.actions.length === 0) return null;
  if (legal.actions.length === 1 && legal.canPass) return legal.actions[0]!;

  let pool = legal.actions;

  // Variant: Ko rule — forbid repeating exact same Swap target immediately
  if (options.koLastSwapKey) {
    const filtered = pool.filter((a) => {
      if (a.type !== 'SwapPiece') return true;
      return `${a.pieceId}:${a.targetPieceId}` !== options.koLastSwapKey;
    });
    if (filtered.length > 0) pool = filtered;
  }

  // Variant: Seat 1 cannot drop Sovereign on turn 1 (keeps Seat 1's SO out of the dead center)
  if (options.forbidSeat1CenterSO && options.isSeat1 && state.ownTurns[house] === 0) {
    const filtered = pool.filter((a) => {
      if (a.type !== 'PlacePiece') return true;
      return state.pieces[a.pieceId]?.type !== 'SO';
    });
    if (filtered.length > 0) pool = filtered;
  }

  const sampleSize = options.sampleSize ?? 50;
  const noise = options.noise ?? 3.5;
  const sample = pool.length > sampleSize ? rng.sample(pool, sampleSize) : pool;
  const { sovereigns, freeNeighbors } = getSovereignContext(state);

  let best = sample[0]!;
  let bestScore = -Infinity;
  for (const act of sample) {
    const sc = scoreAction(state, act, house, sovereigns, freeNeighbors) + rng.uniform(-noise / 2, noise / 2);
    if (sc > bestScore) {
      bestScore = sc;
      best = act;
    }
  }
  return best;
}

// ============================================================================
// EXPERIMENT A.1: Rule A/B Testing in 4P (Ko Swap rule & Seat 1 non-center SO)
// ============================================================================
function runExpA1Variant(
  label: string,
  games: number,
  koRule: boolean,
  forbidSeat1CenterSO: boolean,
  baseSeed: number
) {
  const houses: House[] = ['red', 'blue', 'green', 'amber'];
  let decided = 0;
  let draws = 0;
  const seatWins = [0, 0, 0, 0];
  let totalTurns = 0;
  let totalSwaps = 0;

  for (let g = 0; g < games; g++) {
    const rng = new PRNG(baseSeed + g * 83);
    let state = initGame({ houses, seed: baseSeed + g * 101 });
    const lastSwapByHouse: Record<House, string | null> = { red: null, blue: null, green: null, amber: null };
    let actions = 0;

    while (state.status === 'playing' && actions < 240) {
      const active = state.aliveHouses[state.currentHouseIndex]!;
      const act = pickFilteredSmartAction(state, active, rng, {
        noise: 3.5,
        sampleSize: 50,
        koLastSwapKey: koRule ? lastSwapByHouse[active] : null,
        forbidSeat1CenterSO,
        isSeat1: active === 'red',
      });
      if (!act) {
        state = applyAction(state, { type: 'Pass', house: active }).state;
        actions++;
        continue;
      }
      if (act.type === 'SwapPiece') {
        totalSwaps++;
        lastSwapByHouse[active] = `${act.pieceId}:${act.targetPieceId}`;
      } else {
        lastSwapByHouse[active] = null;
      }
      state = applyAction(state, act).state;
      actions++;
    }

    totalTurns += actions;
    if (state.winner) {
      decided++;
      seatWins[houses.indexOf(state.winner)]!++;
    } else {
      draws++;
    }
  }

  return {
    label,
    games,
    decided,
    decidedPct: Number(((decided / games) * 100).toFixed(1)),
    draws,
    meanTurns: Number((totalTurns / games).toFixed(1)),
    swapsPerGame: Number((totalSwaps / games).toFixed(1)),
    seatWins,
    seatWinPct: seatWins.map((w) => (decided ? Number(((w / decided) * 100).toFixed(1)) : 0)),
  };
}

// ============================================================================
// EXPERIMENT A.2: Explorer Ablation (EX x3 vs EX x2 in 2P and 4P)
// ============================================================================
function runExpA2Explorer(playerCount: 2 | 4, games: number, maxExplorers: 2 | 3, baseSeed: number) {
  const houses: House[] = (['red', 'blue', 'green', 'amber'] as House[]).slice(0, playerCount);
  let decided = 0;
  let totalTurns = 0;
  const killsByPiece: Record<PieceType, number> = { SO: 0, EX: 0, CZ: 0, BS: 0, GI: 0, HE: 0, NI: 0 };
  let totalKills = 0;

  for (let g = 0; g < games; g++) {
    const rng = new PRNG(baseSeed + g * 71);
    let state = initGame({ houses, seed: baseSeed + g * 109 });

    // Remove 1 Explorer per house from reserve if testing EX x2
    if (maxExplorers === 2) {
      for (const h of houses) {
        const thirdEx = Object.values(state.pieces).find((p) => p.house === h && p.type === 'EX');
        if (thirdEx) {
          delete state.pieces[thirdEx.id];
        }
      }
    }

    let actions = 0;
    while (state.status === 'playing' && actions < 240) {
      const active = state.aliveHouses[state.currentHouseIndex]!;
      const prevAlive = state.aliveHouses.length;
      const act = pickFilteredSmartAction(state, active, rng, { noise: 3.5, sampleSize: 50 });
      if (!act) {
        state = applyAction(state, { type: 'Pass', house: active }).state;
        actions++;
        continue;
      }
      let pType: PieceType | null = null;
      if ('pieceId' in act && act.pieceId && state.pieces[act.pieceId]) {
        pType = state.pieces[act.pieceId]!.type;
      } else if (act.type === 'ExilePiece' || act.type === 'SwapPiece') {
        pType = 'NI';
      }
      state = applyAction(state, act).state;
      actions++;
      if (state.aliveHouses.length < prevAlive) {
        const k = prevAlive - state.aliveHouses.length;
        totalKills += k;
        if (pType) killsByPiece[pType] += k;
      }
    }

    totalTurns += actions;
    if (state.winner) decided++;
  }

  return {
    playerCount,
    maxExplorers,
    games,
    decidedPct: Number(((decided / games) * 100).toFixed(1)),
    meanTurns: Number((totalTurns / games).toFixed(1)),
    totalKills,
    exKillSharePct: totalKills ? Number(((killsByPiece.EX / totalKills) * 100).toFixed(1)) : 0,
    killsByPiece,
  };
}

// ============================================================================
// EXPERIMENT A.3: Tension Curve & Kingmaking / Turtling in 3P and 4P
// ============================================================================
function runExpA3Tension(playerCount: 3 | 4, games: number, baseSeed: number) {
  const houses: House[] = (['red', 'blue', 'green', 'amber'] as House[]).slice(0, playerCount);
  const firstKillTurns: number[] = [];
  const secondKillTurns: number[] = [];
  const thirdKillTurns: number[] = [];
  let decided = 0;
  let winnerWasTopKiller = 0;
  let winnerHadZeroPreKills = 0;

  for (let g = 0; g < games; g++) {
    const rng = new PRNG(baseSeed + g * 67);
    let state = initGame({ houses, seed: baseSeed + g * 113 });
    const killsByHouse: Record<House, number> = { red: 0, blue: 0, green: 0, amber: 0 };
    let killsSoFar = 0;
    let actions = 0;

    while (state.status === 'playing' && actions < 240) {
      const active = state.aliveHouses[state.currentHouseIndex]!;
      const prevAlive = state.aliveHouses.length;
      const act = pickFilteredSmartAction(state, active, rng, { noise: 3.5, sampleSize: 50 });
      if (!act) {
        state = applyAction(state, { type: 'Pass', house: active }).state;
        actions++;
        continue;
      }
      state = applyAction(state, act).state;
      actions++;

      if (state.aliveHouses.length < prevAlive) {
        const diff = prevAlive - state.aliveHouses.length;
        for (let k = 0; k < diff; k++) {
          killsSoFar++;
          if (killsSoFar === 1) firstKillTurns.push(actions);
          if (killsSoFar === 2) secondKillTurns.push(actions);
          if (killsSoFar === 3) thirdKillTurns.push(actions);
        }
        // Track pre-final kills (before the winning final blow)
        if (state.status === 'playing') {
          killsByHouse[active] += diff;
        }
      }
    }

    if (state.winner) {
      decided++;
      const maxPreKills = Math.max(...houses.map((h) => killsByHouse[h]));
      if (killsByHouse[state.winner] === maxPreKills && maxPreKills > 0) {
        winnerWasTopKiller++;
      }
      if (killsByHouse[state.winner] === 0) {
        winnerHadZeroPreKills++;
      }
    }
  }

  const avg = (arr: number[]) => (arr.length ? Number((arr.reduce((a, b) => a + b, 0) / arr.length).toFixed(1)) : null);

  return {
    playerCount,
    games,
    decided,
    firstKillAvgTurn: avg(firstKillTurns),
    firstKillRatePct: Number(((firstKillTurns.length / games) * 100).toFixed(1)),
    secondKillAvgTurn: avg(secondKillTurns),
    thirdKillAvgTurn: avg(thirdKillTurns),
    winnerWasTopPreKillerPct: decided ? Number(((winnerWasTopKiller / decided) * 100).toFixed(1)) : 0,
    winnerHadZeroPreKillsPct: decided ? Number(((winnerHadZeroPreKills / decided) * 100).toFixed(1)) : 0,
  };
}

// ============================================================================
// EXPERIMENT A.4: Official Bot Calibration (Easy / Medium / Hard vs Human Novice)
// ============================================================================
function runExpA4BotCalibration(playerCount: 2 | 4, difficulty: BotDifficulty, games: number, baseSeed: number) {
  const houses: House[] = (['red', 'blue', 'green', 'amber'] as House[]).slice(0, playerCount);
  let noviceWins = 0;
  let botWins = 0;
  let draws = 0;

  for (let g = 0; g < games; g++) {
    const rng = new PRNG(baseSeed + g * 59);
    // Rotate novice seat fairly across seats
    const noviceHouse = houses[g % playerCount]!;
    let state = initGame({ houses, seed: baseSeed + g * 127 });
    let actions = 0;

    while (state.status === 'playing' && actions < 220) {
      const active = state.aliveHouses[state.currentHouseIndex]!;
      let act: Action | null;
      if (active === noviceHouse) {
        // Simulated human beginner: basic intuition, high noise (noise=11, sample=18)
        act = pickFilteredSmartAction(state, active, rng, { noise: 11.0, sampleSize: 18 });
      } else {
        // Official production bot from src/ai/bot.ts!
        act = getBotAction(state, active, difficulty, baseSeed + g * 1000 + actions);
      }
      if (!act) {
        state = applyAction(state, { type: 'Pass', house: active }).state;
        actions++;
        continue;
      }
      state = applyAction(state, act).state;
      actions++;
    }

    if (state.winner === noviceHouse) noviceWins++;
    else if (state.winner) botWins++;
    else draws++;
  }

  const decided = noviceWins + botWins;
  return {
    playerCount,
    difficulty,
    games,
    noviceWins,
    botWins,
    draws,
    noviceWinRateAllPct: Number(((noviceWins / games) * 100).toFixed(1)),
    noviceWinRateDecidedPct: decided ? Number(((noviceWins / decided) * 100).toFixed(1)) : 0,
  };
}

const t0 = Date.now();

const expA1 = [
  runExpA1Variant('Control (Actual)', 70, false, false, 2000),
  runExpA1Variant('V1: Ko Anti-Bucle Swap', 70, true, false, 2000),
  runExpA1Variant('V2: J1 sin SO en Centro', 70, false, true, 2000),
  runExpA1Variant('V3: Combinada (Ko + J1)', 70, true, true, 2000),
];

const expA2 = [
  runExpA2Explorer(2, 60, 3, 4000),
  runExpA2Explorer(2, 60, 2, 4000),
  runExpA2Explorer(4, 60, 3, 4500),
  runExpA2Explorer(4, 60, 2, 4500),
];

const expA3 = [
  runExpA3Tension(3, 60, 6000),
  runExpA3Tension(4, 80, 6500),
];

const expA4 = [
  runExpA4BotCalibration(2, 'easy', 50, 8000),
  runExpA4BotCalibration(2, 'medium', 50, 8100),
  runExpA4BotCalibration(2, 'hard', 50, 8200),
  runExpA4BotCalibration(4, 'easy', 40, 8300),
  runExpA4BotCalibration(4, 'medium', 40, 8400),
  runExpA4BotCalibration(4, 'hard', 40, 8500),
];

const elapsedMs = Date.now() - t0;
console.log(JSON.stringify({ elapsedMs, expA1, expA2, expA3, expA4 }, null, 2));
