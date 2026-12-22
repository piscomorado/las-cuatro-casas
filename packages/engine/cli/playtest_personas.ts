import { initGame, applyAction } from '../src/engine.js';
import { getLegalMoves } from '../src/getLegalMoves.js';
import { PRNG } from '../src/rng.js';
import { House, Action, GameState, AxialCoord, PieceType } from '../src/types.js';
import { areNeighbors, getNeighbors, coordToKey, keyToCoord } from '../src/coords.js';

type PersonaId = 'agresivo' | 'defensivo' | 'tactico' | 'equilibrado' | 'novato';

interface PersonaConfig {
  id: PersonaId;
  label: string;
  attackWeight: number;
  defenseWeight: number;
  climbWeight: number;
  specialWeight: number; // Swap / Exile / HE / NI preference
  mobilityWeight: number;
  noise: number;
  sampleSize: number;
}

const PERSONAS: Record<PersonaId, PersonaConfig> = {
  agresivo: {
    id: 'agresivo',
    label: '🔥 Agresivo (Rush 6/6)',
    attackWeight: 2.1,
    defenseWeight: 0.7,
    climbWeight: 1.9,
    specialWeight: 1.1,
    mobilityWeight: 1.0,
    noise: 2.5,
    sampleSize: 60,
  },
  defensivo: {
    id: 'defensivo',
    label: '🛡️ Defensivo (Fortaleza)',
    attackWeight: 0.85,
    defenseWeight: 2.2,
    climbWeight: 0.9,
    specialWeight: 1.0,
    mobilityWeight: 1.3,
    noise: 2.5,
    sampleSize: 60,
  },
  tactico: {
    id: 'tactico',
    label: '🎯 Táctico (Control/NI/HE)',
    attackWeight: 1.35,
    defenseWeight: 1.35,
    climbWeight: 1.5,
    specialWeight: 2.0,
    mobilityWeight: 1.5,
    noise: 1.8,
    sampleSize: 70,
  },
  equilibrado: {
    id: 'equilibrado',
    label: '⚖️ Equilibrado (Estándar)',
    attackWeight: 1.1,
    defenseWeight: 1.1,
    climbWeight: 1.1,
    specialWeight: 1.0,
    mobilityWeight: 1.0,
    noise: 3.5,
    sampleSize: 50,
  },
  novato: {
    id: 'novato',
    label: '🎲 Novato / Casual',
    attackWeight: 0.6,
    defenseWeight: 0.5,
    climbWeight: 0.5,
    specialWeight: 0.4,
    mobilityWeight: 0.5,
    noise: 14.0,
    sampleSize: 20,
  },
};

function freeNb(state: GameState, cell: AxialCoord): number {
  let free = 0;
  for (const nb of getNeighbors(cell)) {
    const key = coordToKey(nb);
    if ((state.board[key]?.length ?? 0) === 0) free++;
  }
  return free;
}

function personaSiegeDelta(
  actingHouse: House,
  cell: AxialCoord,
  fill: boolean,
  sovereigns: { house: House; coord: AxialCoord }[],
  freeNeighbors: Record<House, number>,
  p: PersonaConfig,
  skipSelf = false
): number {
  let delta = 0.0;
  for (const { house, coord } of sovereigns) {
    if (skipSelf && house === actingHouse) continue;
    if (!areNeighbors(cell, coord)) continue;
    const d = fill ? -1.0 : 1.0;
    if (house === actingHouse) {
      delta += 3.0 * p.defenseWeight * d;
      if (fill && (freeNeighbors[house] ?? 6) <= 1) delta -= 8.0 * p.defenseWeight;
    } else {
      delta -= 2.5 * p.attackWeight * d;
      if (fill && (freeNeighbors[house] ?? 6) <= 1) delta += 5.5 * p.attackWeight;
    }
  }
  return delta;
}

function scorePersonaAction(
  state: GameState,
  action: Action,
  house: House,
  sovereigns: { house: House; coord: AxialCoord }[],
  freeNeighbors: Record<House, number>,
  p: PersonaConfig
): number {
  if (action.type === 'Pass') return -12.0;

  if (action.type === 'PlacePiece') {
    const c = action.to;
    let own = 0;
    for (const nb of getNeighbors(c)) {
      const st = state.board[coordToKey(nb)];
      if (st && st.length > 0 && state.pieces[st[st.length - 1]!]!.house === house) own++;
    }
    let s =
      0.2 * own +
      0.15 * p.mobilityWeight * freeNb(state, c) +
      personaSiegeDelta(house, c, true, sovereigns, freeNeighbors, p);
    const piece = state.pieces[action.pieceId]!;
    if (state.ownTurns[house] <= 3) s += 0.9;
    if (piece.type === 'SO' && state.ownTurns[house] >= 2) s += 1.6;
    if (['NI', 'HE'].includes(piece.type)) s += 0.35 * p.specialWeight;
    if (['BS', 'CZ', 'GI'].includes(piece.type)) s += 0.25 * p.attackWeight;
    return s;
  }

  if (action.type === 'ExilePiece') {
    const target = state.pieces[action.targetPieceId]!;
    const c = keyToCoord(target.cellKey!);
    let s = 2.4 * p.specialWeight + personaSiegeDelta(house, c, false, sovereigns, freeNeighbors, p);
    if (['EX', 'CZ', 'BS', 'GI'].includes(target.type)) s += 0.5 * p.specialWeight;
    return s;
  }

  if (action.type === 'SwapPiece') {
    const b = action.to;
    const orig = action.from;
    const target = state.pieces[action.targetPieceId]!;
    let s = 1.2 * p.specialWeight;
    if (target.type === 'SO' && state.aliveHouses.includes(target.house)) {
      const fa = freeNb(state, orig);
      const fb = freeNb(state, b);
      const d = fa - fb;
      if (target.house === house) {
        s = 3.0 * p.defenseWeight * d;
        if (fa === 0) s -= 8.0 * p.defenseWeight;
      } else {
        s = 1.0 * p.specialWeight - 2.5 * p.attackWeight * d;
        if (fa === 0) s += 5.0 * p.attackWeight;
      }
    }
    return s;
  }

  // MovePiece, ClimbStack, DescendStack
  const d = action.to;
  const orig = action.from;
  const piece = state.pieces[action.pieceId]!;

  if (piece.type === 'SO') {
    let s = 3.2 * p.defenseWeight * (freeNb(state, d) + 1 - freeNb(state, orig));
    if (freeNb(state, d) === 0) s -= 9.0 * p.defenseWeight;
    s += personaSiegeDelta(house, d, true, sovereigns, freeNeighbors, p, true);
    s += personaSiegeDelta(house, orig, false, sovereigns, freeNeighbors, p, true);
    return s;
  }

  let s = 0.0;
  const destStack = state.board[coordToKey(d)];
  if (destStack && destStack.length > 0) {
    const top = state.pieces[destStack[destStack.length - 1]!]!;
    if (top.type === 'SO' && state.aliveHouses.includes(top.house)) {
      s += top.house !== house ? 2.8 * p.climbWeight : -3.5 * p.defenseWeight;
    } else if (top.house !== house) {
      s += 0.9 * p.climbWeight;
    }
  } else {
    s = 0.14 * p.mobilityWeight * freeNb(state, d) + personaSiegeDelta(house, d, true, sovereigns, freeNeighbors, p);
  }

  const origStack = state.board[coordToKey(orig)];
  if (action.type !== 'DescendStack' && (origStack?.length ?? 0) === 1) {
    s += personaSiegeDelta(house, orig, false, sovereigns, freeNeighbors, p);
  }

  return s;
}

function pickPersonaAction(state: GameState, house: House, p: PersonaConfig, rng: PRNG): Action | null {
  const legal = getLegalMoves(state, house);
  if (legal.actions.length === 0) return null;
  if (legal.actions.length === 1 && legal.canPass) return legal.actions[0]!;

  const sample = legal.actions.length > p.sampleSize ? rng.sample(legal.actions, p.sampleSize) : legal.actions;
  const sovereigns: { house: House; coord: AxialCoord }[] = [];
  const freeNeighbors: Record<House, number> = { red: 6, blue: 6, green: 6, amber: 6 };

  for (const h of state.aliveHouses) {
    const so = Object.values(state.pieces).find(
      (pc) => pc.house === h && pc.type === 'SO' && pc.location === 'board' && pc.cellKey
    );
    if (so && so.cellKey) {
      const coord = keyToCoord(so.cellKey);
      sovereigns.push({ house: h, coord });
      freeNeighbors[h] = freeNb(state, coord);
    }
  }

  let bestAction = sample[0]!;
  let bestScore = -Infinity;
  for (const act of sample) {
    const sc = scorePersonaAction(state, act, house, sovereigns, freeNeighbors, p) + rng.uniform(-p.noise / 2, p.noise / 2);
    if (sc > bestScore) {
      bestScore = sc;
      bestAction = act;
    }
  }
  return bestAction;
}

interface ModeStats {
  playerCount: number;
  games: number;
  decided: number;
  draws: number;
  turns: number[];
  seatWins: number[];
  personaPlays: Record<PersonaId, number>;
  personaWins: Record<PersonaId, number>;
  killingBlowPiece: Record<PieceType, number>;
  actionCounts: Record<string, number>;
  ruinsPerGameTotal: number;
  sovereignKillsTotal: number;
}

function emptyPieceMap(): Record<PieceType, number> {
  return { SO: 0, EX: 0, CZ: 0, BS: 0, GI: 0, HE: 0, NI: 0 };
}

function emptyPersonaMap(): Record<PersonaId, number> {
  return { agresivo: 0, defensivo: 0, tactico: 0, equilibrado: 0, novato: 0 };
}

function runBatch(playerCount: 2 | 3 | 4, games: number, baseSeed: number): ModeStats {
  const allHouses: House[] = ['red', 'blue', 'green', 'amber'];
  const houses = allHouses.slice(0, playerCount);
  const personaList: PersonaId[] = ['agresivo', 'defensivo', 'tactico', 'equilibrado', 'novato'];

  const stats: ModeStats = {
    playerCount,
    games,
    decided: 0,
    draws: 0,
    turns: [],
    seatWins: Array(playerCount).fill(0),
    personaPlays: emptyPersonaMap(),
    personaWins: emptyPersonaMap(),
    killingBlowPiece: emptyPieceMap(),
    actionCounts: {},
    ruinsPerGameTotal: 0,
    sovereignKillsTotal: 0,
  };

  for (let g = 0; g < games; g++) {
    const rng = new PRNG(baseSeed + g * 97);
    // Assign balanced rotating personas to seats
    const seatPersonas: Record<House, PersonaConfig> = {} as Record<House, PersonaConfig>;
    for (let s = 0; s < playerCount; s++) {
      const pid = personaList[(g + s * 2 + Math.floor(g / 5)) % personaList.length]!;
      seatPersonas[houses[s]!] = PERSONAS[pid];
      stats.personaPlays[pid]++;
    }

    let state = initGame({ houses, seed: baseSeed + g * 131 });
    let actionsTaken = 0;
    const MAX_ACTIONS = 260;

    while (state.status === 'playing' && actionsTaken < MAX_ACTIONS) {
      const active = state.aliveHouses[state.currentHouseIndex]!;
      const prevAliveCount = state.aliveHouses.length;
      const act = pickPersonaAction(state, active, seatPersonas[active], rng);
      if (!act) {
        state = applyAction(state, { type: 'Pass', house: active }).state;
        actionsTaken++;
        continue;
      }

      stats.actionCounts[act.type] = (stats.actionCounts[act.type] ?? 0) + 1;

      let actingPieceType: PieceType | null = null;
      if ('pieceId' in act && act.pieceId && state.pieces[act.pieceId]) {
        actingPieceType = state.pieces[act.pieceId]!.type;
      } else if (act.type === 'ExilePiece' || act.type === 'SwapPiece') {
        actingPieceType = 'NI';
      }

      const res = applyAction(state, act);
      state = res.state;
      actionsTaken++;

      if (state.aliveHouses.length < prevAliveCount) {
        const kills = prevAliveCount - state.aliveHouses.length;
        stats.sovereignKillsTotal += kills;
        if (actingPieceType) {
          stats.killingBlowPiece[actingPieceType] += kills;
        }
      }
    }

    stats.turns.push(actionsTaken);
    const ruinPieces = Object.values(state.pieces).filter(
      (pc) => pc.location === 'board' && !state.aliveHouses.includes(pc.house)
    ).length;
    stats.ruinsPerGameTotal += ruinPieces;

    if (state.winner) {
      stats.decided++;
      const seatIdx = houses.indexOf(state.winner);
      if (seatIdx >= 0) stats.seatWins[seatIdx]!++;
      const winPid = seatPersonas[state.winner].id;
      stats.personaWins[winPid]++;
    } else {
      stats.draws++;
    }
  }

  return stats;
}

const t0 = Date.now();
const results = [
  runBatch(2, 100, 1000),
  runBatch(3, 60, 5000),
  runBatch(4, 120, 9000),
];
const elapsedMs = Date.now() - t0;

console.log(JSON.stringify({ elapsedMs, results }, null, 2));
