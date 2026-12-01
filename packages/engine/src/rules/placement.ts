import { GameState, House, AxialCoord, CellKey, IllegalReason, PieceType } from '../types.js';
import { coordToKey, getNeighbors } from '../coords.js';

/**
 * Permanent Opening Rule: checks whether 'coord' is adjacent to any Sovereign ('SO')
 * currently on the board. No house may place its Sovereign adjacent to another Sovereign
 * during the initial 3 setup moves.
 */
export function isAdjacentToAnySovereign(state: GameState, coord: AxialCoord): boolean {
  const neighborKeys = new Set(getNeighbors(coord).map(coordToKey));
  for (const piece of Object.values(state.pieces)) {
    if (piece.type === 'SO' && piece.location === 'board' && piece.cellKey) {
      if (neighborKeys.has(piece.cellKey)) {
        return true;
      }
    }
  }
  return false;
}

export function validatePlacement(
  state: GameState,
  house: House,
  coord: AxialCoord,
  pieceType?: PieceType
): { valid: boolean; reason?: IllegalReason } {
  const targetKey = coordToKey(coord);

  // Target cell must be empty on the board
  const existingStack = state.board[targetKey];
  if (existingStack && existingStack.length > 0) {
    return { valid: false, reason: 'CELL_OCCUPIED' };
  }

  // Permanent Rule: No house may place a Sovereign adjacent to another Sovereign
  // during the opening 3 moves (or any Sovereign placement).
  if (pieceType === 'SO' && isAdjacentToAnySovereign(state, coord)) {
    return { valid: false, reason: 'SOVEREIGN_ADJACENT_SETUP_FORBIDDEN' };
  }

  const occupiedKeys = new Set(Object.keys(state.board).filter((k) => (state.board[k as CellKey]?.length ?? 0) > 0));

  // If the board is completely empty, first piece of the game can be placed anywhere (usually (0,0))
  if (occupiedKeys.size === 0) {
    return { valid: true };
  }

  const neighbors = getNeighbors(coord);
  const neighborKeys = neighbors.map(coordToKey);
  const occupiedNeighborKeys = neighborKeys.filter((k) => occupiedKeys.has(k as CellKey));

  // Must touch at least one piece on the board
  if (occupiedNeighborKeys.length === 0) {
    return { valid: false, reason: 'STRICT_COLONY_VIOLATION' };
  }

  // Sixth space exception: cannot complete the 6th neighboring cell of any living Sovereign
  // Checked with priority so completing a siege by placement is explicitly flagged
  if (wouldCompleteSixthSpace(state, coord)) {
    return { valid: false, reason: 'CANNOT_COMPLETE_SIXTH_SPACE' };
  }

  // Count pieces of this house currently on board
  let piecesOfHouseOnBoard = 0;
  for (const p of Object.values(state.pieces)) {
    if (p.house === house && p.location === 'board') {
      piecesOfHouseOnBoard++;
    }
  }

  // First piece of this house: can touch existing formation (even enemy pieces)
  if (piecesOfHouseOnBoard === 0) {
    return { valid: true };
  }

  // Subsequent placements: STRICT COLONY RULE matching reference Python engine:
  // Must touch at least one friendly piece (top piece of friendly house)
  // AND MUST NOT touch any enemy piece belonging to an ALIVE house!
  let touchesFriendly = false;
  let touchesAliveEnemy = false;

  for (const nbKey of occupiedNeighborKeys) {
    const stack = state.board[nbKey as CellKey];
    if (stack && stack.length > 0) {
      const topPieceId = stack[stack.length - 1]!;
      const topPiece = state.pieces[topPieceId];
      if (topPiece) {
        if (topPiece.house === house && topPiece.location !== 'ruin') {
          touchesFriendly = true;
        } else if (topPiece.house !== house && state.aliveHouses.includes(topPiece.house)) {
          touchesAliveEnemy = true;
        }
      }
    }
  }

  if (!touchesFriendly || touchesAliveEnemy) {
    return { valid: false, reason: 'STRICT_COLONY_VIOLATION' };
  }

  return { valid: true };
}

/**
 * Checks whether placing a piece at 'coord' would complete the sixth neighboring occupied space
 * around any living Sovereign on the board.
 */
export function wouldCompleteSixthSpace(state: GameState, coord: AxialCoord): boolean {
  for (const piece of Object.values(state.pieces)) {
    if (piece.type === 'SO' && piece.location === 'board' && piece.cellKey) {
      if (!state.aliveHouses.includes(piece.house)) continue;

      const parts = piece.cellKey.split(',');
      const soCoord = {
        q: Number(parts[0]),
        r: Number(parts[1]),
      };
      const soNeighbors = getNeighbors(soCoord);

      // Is target coord one of the neighbors of this Sovereign?
      const isNeighborOfSO = soNeighbors.some((n) => n.q === coord.q && n.r === coord.r);
      if (isNeighborOfSO) {
        let occupiedNeighbors = 0;
        for (const sn of soNeighbors) {
          const snKey = coordToKey(sn);
          if ((state.board[snKey]?.length ?? 0) > 0) {
            occupiedNeighbors++;
          }
        }
        if (occupiedNeighbors === 5) {
          return true;
        }
      }
    }
  }
  return false;
}
