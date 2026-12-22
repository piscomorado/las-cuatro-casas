import { House, PieceType, GameState, getNeighbors, coordToKey, keyToCoord } from '@lcch/engine';

export type FatalityWarriorKey = 'explorador' | 'cazador' | 'bestia' | 'gigante' | 'hechicero' | 'nigromante';

export interface FatalityEntry {
  id: string; // e.g. "explorador_red"
  warrior: FatalityWarriorKey;
  pieceType: PieceType;
  warriorName: string;
  victimHouse: House;
  victimHouseName: string;
  spriteUrl: string;
}

export const PIECE_TO_FATALITY_WARRIOR: Partial<Record<PieceType, FatalityWarriorKey>> = {
  EX: 'explorador',
  CZ: 'cazador',
  BS: 'bestia',
  GI: 'gigante',
  HE: 'hechicero',
  NI: 'nigromante',
};

const WARRIOR_META: Array<{ key: FatalityWarriorKey; pieceType: PieceType; name: string }> = [
  { key: 'explorador', pieceType: 'EX', name: 'Explorador' },
  { key: 'cazador', pieceType: 'CZ', name: 'Cazador' },
  { key: 'bestia', pieceType: 'BS', name: 'Bestia' },
  { key: 'gigante', pieceType: 'GI', name: 'Gigante' },
  { key: 'hechicero', pieceType: 'HE', name: 'Hechicero' },
  { key: 'nigromante', pieceType: 'NI', name: 'Nigromante' },
];

export const HOUSE_LABELS: Record<House, string> = {
  red: 'Casa Roja',
  blue: 'Casa Azul',
  green: 'Casa Verde',
  amber: 'Casa Ámbar',
};

const HOUSE_ORDER: House[] = ['red', 'blue', 'green', 'amber'];

export const FATALITY_CATALOG: FatalityEntry[] = WARRIOR_META.flatMap((w) =>
  HOUSE_ORDER.map((h) => ({
    id: `${w.key}_${h}`,
    warrior: w.key,
    pieceType: w.pieceType,
    warriorName: w.name,
    victimHouse: h,
    victimHouseName: HOUSE_LABELS[h],
    spriteUrl: `/vfx/fatality_${w.key}_${h}_b64.webp?v=g6x5v3`,
  }))
);

export interface PlayerProgress {
  unlockedFatalities: string[];
  houseXp: Record<House, number>;
  houseWins: Record<House, number>;
  totalMatches: number;
  totalWins: number;
  winStreak: number;
  bestWinStreak: number;
  oracleSeal: boolean;
  dailySolvedDates: string[]; // YYYY-MM-DD
  dailyStreak: number;
  dailyBestStreak: number;
  dailyShieldUsedDate: string | null;
}

const STORAGE_KEY = 'sg_player_progress_v1';

const DEFAULT_PROGRESS: PlayerProgress = {
  unlockedFatalities: [],
  houseXp: { red: 0, blue: 0, green: 0, amber: 0 },
  houseWins: { red: 0, blue: 0, green: 0, amber: 0 },
  totalMatches: 0,
  totalWins: 0,
  winStreak: 0,
  bestWinStreak: 0,
  oracleSeal: false,
  dailySolvedDates: [],
  dailyStreak: 0,
  dailyBestStreak: 0,
  dailyShieldUsedDate: null,
};

export function loadPlayerProgress(): PlayerProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PROGRESS, houseXp: { ...DEFAULT_PROGRESS.houseXp }, houseWins: { ...DEFAULT_PROGRESS.houseWins } };
    const parsed = JSON.parse(raw) as Partial<PlayerProgress>;
    return {
      ...DEFAULT_PROGRESS,
      ...parsed,
      houseXp: { ...DEFAULT_PROGRESS.houseXp, ...(parsed.houseXp ?? {}) },
      houseWins: { ...DEFAULT_PROGRESS.houseWins, ...(parsed.houseWins ?? {}) },
      unlockedFatalities: Array.isArray(parsed.unlockedFatalities) ? parsed.unlockedFatalities : [],
      dailySolvedDates: Array.isArray(parsed.dailySolvedDates) ? parsed.dailySolvedDates : [],
    };
  } catch {
    return { ...DEFAULT_PROGRESS, houseXp: { ...DEFAULT_PROGRESS.houseXp }, houseWins: { ...DEFAULT_PROGRESS.houseWins } };
  }
}

export function savePlayerProgress(p: PlayerProgress): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(p));
  } catch {
    // Ignore storage quota / private mode errors
  }
}

export function getTodayIsoDate(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function isTodayDailySolved(p: PlayerProgress): boolean {
  return p.dailySolvedDates.includes(getTodayIsoDate());
}

export interface HouseRankInfo {
  title: string;
  level: number;
  currentXp: number;
  nextLevelXp: number;
  progressPct: number;
}

const RANK_TIERS = [
  { minXp: 0, title: 'Iniciado' },
  { minXp: 80, title: 'Centinela' },
  { minXp: 200, title: 'Verdugo' },
  { minXp: 400, title: 'Señor de Ruinas' },
  { minXp: 700, title: 'Dios Salvaje' },
];

export function getHouseRank(xp: number): HouseRankInfo {
  let idx = 0;
  for (let i = 0; i < RANK_TIERS.length; i++) {
    if (xp >= RANK_TIERS[i]!.minXp) idx = i;
  }
  const cur = RANK_TIERS[idx]!;
  const next = RANK_TIERS[idx + 1];
  if (!next) {
    return { title: cur.title, level: idx + 1, currentXp: xp, nextLevelXp: xp, progressPct: 100 };
  }
  const span = next.minXp - cur.minXp;
  const pct = Math.min(100, Math.max(0, Math.round(((xp - cur.minXp) / span) * 100)));
  return { title: cur.title, level: idx + 1, currentXp: xp, nextLevelXp: next.minXp, progressPct: pct };
}

export function grantOracleSeal(): PlayerProgress {
  const p = loadPlayerProgress();
  if (!p.oracleSeal) {
    p.oracleSeal = true;
    savePlayerProgress(p);
  }
  return p;
}

export function unlockFatality(pieceType: PieceType, victimHouse: House): { progress: PlayerProgress; isNew: boolean; entry: FatalityEntry | null } {
  const warrior = PIECE_TO_FATALITY_WARRIOR[pieceType];
  const p = loadPlayerProgress();
  if (!warrior) return { progress: p, isNew: false, entry: null };
  const id = `${warrior}_${victimHouse}`;
  const entry = FATALITY_CATALOG.find((e) => e.id === id) ?? null;
  if (!entry) return { progress: p, isNew: false, entry: null };

  let isNew = false;
  if (!p.unlockedFatalities.includes(id)) {
    p.unlockedFatalities = [...p.unlockedFatalities, id];
    isNew = true;
    savePlayerProgress(p);
  }
  return { progress: p, isNew, entry };
}

export function recordDailySolved(house: House = 'red'): { progress: PlayerProgress; xpGained: number } {
  const p = loadPlayerProgress();
  const today = getTodayIsoDate();
  if (p.dailySolvedDates.includes(today)) {
    return { progress: p, xpGained: 0 };
  }

  const prevDate = p.dailySolvedDates[p.dailySolvedDates.length - 1];
  let nextStreak = 1;
  if (prevDate) {
    const diffDays = Math.round(
      (new Date(`${today}T12:00:00`).getTime() - new Date(`${prevDate}T12:00:00`).getTime()) / 86400000
    );
    if (diffDays === 1) {
      nextStreak = p.dailyStreak + 1;
    } else if (diffDays === 2 && p.dailyShieldUsedDate !== prevDate) {
      // 1-day healthy forgiveness shield
      nextStreak = p.dailyStreak + 1;
      p.dailyShieldUsedDate = today;
    }
  }

  p.dailySolvedDates = [...p.dailySolvedDates, today];
  p.dailyStreak = nextStreak;
  p.dailyBestStreak = Math.max(p.dailyBestStreak, nextStreak);
  const xpGained = 40;
  p.houseXp[house] = (p.houseXp[house] ?? 0) + xpGained;
  savePlayerProgress(p);
  return { progress: p, xpGained };
}

export interface MatchTacticalSummary {
  turns: number;
  ruinsCount: number;
  swapsCount: number;
  exilesCount: number;
  bestEnemySiege: number; // 0..6 (for Near-Miss feedback on defeat!)
  tacticalTitle: { icon: string; name: string; reason: string };
  xpGained: number;
  newlyUnlockedFatality?: FatalityEntry | null;
}

export function computeAndRecordMatchOutcome(
  state: GameState,
  playerHouse: House,
  didWin: boolean,
  newlyUnlockedFatality?: FatalityEntry | null
): { progress: PlayerProgress; summary: MatchTacticalSummary } {
  const p = loadPlayerProgress();
  const ruinsCount = Object.values(state.pieces).filter(
    (pc) => pc.location === 'board' && !state.aliveHouses.includes(pc.house)
  ).length;
  const swapsCount = state.metrics?.swaps ?? 0;
  const exilesCount = state.metrics?.destierros ?? 0;

  // Compute closest enemy Sovereign siege for Near-Miss Effect!
  let bestEnemySiege = 0;
  for (const pc of Object.values(state.pieces)) {
    if (pc.type === 'SO' && pc.house !== playerHouse && pc.location === 'board' && pc.cellKey) {
      const coord = keyToCoord(pc.cellKey);
      let occ = 0;
      for (const nb of getNeighbors(coord)) {
        if ((state.board[coordToKey(nb)]?.length ?? 0) > 0) occ++;
      }
      if (occ > bestEnemySiege) bestEnemySiege = occ;
    }
  }

  // Pick a genuine Tactical Title (Peak-End Rule)
  let tacticalTitle = { icon: '⚔️', name: 'Guerrero de la Arena', reason: 'Luchaste con honor en el Territorio' };
  if (didWin && state.turn <= 24) {
    tacticalTitle = { icon: '⚡', name: 'Relámpago Monumental', reason: `Victoria fulminante en ${state.turn} acciones` };
  } else if (didWin && ruinsCount >= 3) {
    tacticalTitle = { icon: '🪨', name: 'Arquitecto de Ruinas', reason: `Dominaste el tablero entre ${ruinsCount} Ruinas` };
  } else if (swapsCount >= 3 || exilesCount >= 2) {
    tacticalTitle = { icon: '💀', name: 'Maestro del Espejo', reason: 'Manipulaste el mapa con el Nigromante' };
  } else if (didWin && newlyUnlockedFatality) {
    tacticalTitle = { icon: '👑', name: 'Verdugo Implacable', reason: `Revelaste Fatality de ${newlyUnlockedFatality.warriorName}` };
  } else if (!didWin && bestEnemySiege >= 5) {
    tacticalTitle = { icon: '🔥', name: 'A Un Paso del Trono', reason: 'Dejaste a un Soberano rival a 5/6' };
  } else if (didWin) {
    tacticalTitle = { icon: '🏆', name: 'Soberano Invicto', reason: `Conquistaste el Territorio con ${HOUSE_LABELS[playerHouse]}` };
  }

  const xpGained = didWin ? 60 + (newlyUnlockedFatality ? 25 : 0) : 20 + bestEnemySiege * 4;
  p.totalMatches += 1;
  p.houseXp[playerHouse] = (p.houseXp[playerHouse] ?? 0) + xpGained;
  if (didWin) {
    p.totalWins += 1;
    p.houseWins[playerHouse] = (p.houseWins[playerHouse] ?? 0) + 1;
    p.winStreak += 1;
    p.bestWinStreak = Math.max(p.bestWinStreak, p.winStreak);
  } else {
    p.winStreak = 0;
  }
  savePlayerProgress(p);

  return {
    progress: p,
    summary: {
      turns: state.turn,
      ruinsCount,
      swapsCount,
      exilesCount,
      bestEnemySiege,
      tacticalTitle,
      xpGained,
      newlyUnlockedFatality,
    },
  };
}

export function buildWhatsAppShareText(opts: {
  didWin: boolean;
  house: House;
  turns: number;
  title: string;
  unlockedCount: number;
}): string {
  const houseName = HOUSE_LABELS[opts.house];
  if (opts.didWin) {
    return `⚔️ SAVAGE GODS · ¡Destroné a mis rivales en ${opts.turns} jugadas con ${houseName}! 👑\nTítulo: ${opts.title} · Grimorio: ${opts.unlockedCount}/24 Fatalities.\n¿Puedes vencer a mi Soberano? 👉 https://web-rho-khaki-68.vercel.app/`;
  }
  return `🔥 SAVAGE GODS · ¡Qué batalla brutal con ${houseName}! (${opts.turns} jugadas · ${opts.title}).\n¿Te atreves a una revancha? 👉 https://web-rho-khaki-68.vercel.app/`;
}
