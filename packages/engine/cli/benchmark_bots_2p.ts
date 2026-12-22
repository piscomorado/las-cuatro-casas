import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { initGame, applyAction } from '../src/engine.js';
import { getLegalMoves } from '../src/getLegalMoves.js';
import { getBotAction, BotDifficulty } from '../src/ai/bot.js';
import { PRNG } from '../src/rng.js';
import { House, Action, GameState, AxialCoord } from '../src/types.js';
import { areNeighbors, getNeighbors, coordToKey, keyToCoord } from '../src/coords.js';

type PersonaId = 'agresivo' | 'defensivo' | 'tactico' | 'equilibrado' | 'novato';

interface PersonaConfig {
  id: PersonaId;
  label: string;
  attackWeight: number;
  defenseWeight: number;
  climbWeight: number;
  specialWeight: number;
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
    if ((state.board[coordToKey(nb)]?.length ?? 0) === 0) free++;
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

  let best = sample[0]!;
  let bestScore = -Infinity;
  for (const act of sample) {
    const sc = scorePersonaAction(state, act, house, sovereigns, freeNeighbors, p) + rng.uniform(-p.noise / 2, p.noise / 2);
    if (sc > bestScore) {
      bestScore = sc;
      best = act;
    }
  }
  return best;
}

function runPersonaVsAllBots(personaId: PersonaId, gamesPerBot: number) {
  const persona = PERSONAS[personaId];
  const difficulties: BotDifficulty[] = ['easy', 'medium', 'hard'];
  const houses: House[] = ['red', 'blue'];
  const personaIdx = ['agresivo', 'defensivo', 'tactico', 'equilibrado', 'novato'].indexOf(personaId);

  return difficulties.map((difficulty, dIdx) => {
    const baseSeed = 10000 + personaIdx * 1000 + dIdx * 300;
    let botWins = 0;
    let personaWins = 0;
    let draws = 0;
    let botWinsSeat1 = 0;
    let botWinsSeat2 = 0;
    let personaWinsSeat1 = 0;
    let personaWinsSeat2 = 0;
    const turnsList: number[] = [];

    for (let g = 0; g < gamesPerBot; g++) {
      const rng = new PRNG(baseSeed + g * 53);
      // Alternate who goes first 50/50 (red = Seat 1, blue = Seat 2)
      const personaHouse: House = g % 2 === 0 ? 'red' : 'blue';
      let state = initGame({ houses, seed: baseSeed + g * 97 });
      let actions = 0;

      while (state.status === 'playing' && actions < 220) {
        const active = state.aliveHouses[state.currentHouseIndex]!;
        let act: Action | null;
        if (active === personaHouse) {
          act = pickPersonaAction(state, active, persona, rng);
        } else {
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

      turnsList.push(actions);
      if (state.winner === personaHouse) {
        personaWins++;
        if (personaHouse === 'red') personaWinsSeat1++;
        else personaWinsSeat2++;
      } else if (state.winner) {
        botWins++;
        if (personaHouse === 'blue') botWinsSeat1++;
        else botWinsSeat2++;
      } else {
        draws++;
      }
    }

    turnsList.sort((a, b) => a - b);
    const meanTurns = Number((turnsList.reduce((a, b) => a + b, 0) / turnsList.length).toFixed(1));
    const medianTurns = turnsList[Math.floor(turnsList.length / 2)]!;
    const decided = botWins + personaWins;

    return {
      persona: personaId,
      personaLabel: persona.label,
      difficulty,
      games: gamesPerBot,
      personaWins,
      botWins,
      draws,
      personaWinAllPct: Number(((personaWins / gamesPerBot) * 100).toFixed(1)),
      botWinAllPct: Number(((botWins / gamesPerBot) * 100).toFixed(1)),
      drawPct: Number(((draws / gamesPerBot) * 100).toFixed(1)),
      personaWinDecidedPct: decided ? Number(((personaWins / decided) * 100).toFixed(1)) : 0,
      botWinDecidedPct: decided ? Number(((botWins / decided) * 100).toFixed(1)) : 0,
      meanTurns,
      medianTurns,
      personaWinsSeat1,
      personaWinsSeat2,
      botWinsSeat1,
      botWinsSeat2,
    };
  });
}

// CLI Entrypoint: worker mode (--persona=...) or parallel coordinator mode
const args = process.argv.slice(2);
const personaArg = args.find((a) => a.startsWith('--persona='))?.split('=')[1] as PersonaId | undefined;
const gamesArg = Number(args.find((a) => a.startsWith('--games='))?.split('=')[1] ?? 135);

if (personaArg) {
  const rows = runPersonaVsAllBots(personaArg, gamesArg);
  console.log(JSON.stringify(rows));
} else {
  const t0 = Date.now();
  const personaList: PersonaId[] = ['agresivo', 'defensivo', 'tactico', 'equilibrado', 'novato'];
  const selfPath = fileURLToPath(import.meta.url);

  Promise.all(
    personaList.map(
      (pid) =>
        new Promise<unknown[]>((resolve, reject) => {
          const child = spawn(process.execPath, [...process.execArgv, selfPath, `--persona=${pid}`, `--games=${gamesArg}`], {
            stdio: ['ignore', 'pipe', 'pipe'],
          });
          let out = '';
          let err = '';
          child.stdout.on('data', (d) => (out += d.toString()));
          child.stderr.on('data', (d) => (err += d.toString()));
          child.on('close', (code) => {
            if (code !== 0) return reject(new Error(`Worker ${pid} failed (${code}): ${err}`));
            const idx = out.indexOf('[');
            resolve(JSON.parse(out.slice(idx)));
          });
        })
    )
  )
    .then((chunks) => {
      const rows = chunks.flat();
      const totalGames = rows.reduce((acc: number, r: any) => acc + r.games, 0);
      console.log(JSON.stringify({ elapsedMs: Date.now() - t0, totalGames, rows }, null, 2));
    })
    .catch((e) => {
      console.error(e);
      process.exit(1);
    });
}
