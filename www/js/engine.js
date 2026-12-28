export const OBJECT_META = {
  chair: { label: "poltrona", article: "uma", occupiable: true },
  bed: { label: "cama", article: "uma", occupiable: true },
  sofa: { label: "sofá", article: "um", occupiable: true },
  rug: { label: "tapete", article: "um", occupiable: true },
  plant: { label: "planta", article: "uma", occupiable: false },
  tv: { label: "TV", article: "uma", occupiable: false },
  table: { label: "mesa", article: "uma", occupiable: false },
  shelf: { label: "estante", article: "uma", occupiable: false },
  stereo: { label: "aparelho de som", article: "um", occupiable: false },
};

export function getObjectAt(puzzle, r, c) {
  return puzzle.objects.find((o) => o.r === r && o.c === c) || null;
}

export function isOccupiable(puzzle, r, c) {
  if (r < 0 || c < 0 || r >= puzzle.size || c >= puzzle.size) return false;
  const obj = getObjectAt(puzzle, r, c);
  if (!obj) return true;
  return Boolean(OBJECT_META[obj.type]?.occupiable);
}

export function getRoomId(puzzle, r, c) {
  if (r < 0 || c < 0 || r >= puzzle.size || c >= puzzle.size) return null;
  return puzzle.roomGrid[r][c];
}

export function getRoomName(puzzle, roomId) {
  return puzzle.rooms.find((rm) => rm.id === roomId)?.name || roomId;
}

export function getCellWalls(puzzle, r, c) {
  const room = getRoomId(puzzle, r, c);
  return {
    top: r === 0 || getRoomId(puzzle, r - 1, c) !== room,
    right: c === puzzle.size - 1 || getRoomId(puzzle, r, c + 1) !== room,
    bottom: r === puzzle.size - 1 || getRoomId(puzzle, r + 1, c) !== room,
    left: c === 0 || getRoomId(puzzle, r, c - 1) !== room,
  };
}

export function isCorner(puzzle, r, c) {
  const w = getCellWalls(puzzle, r, c);
  return (w.top && w.left) || (w.top && w.right) || (w.bottom && w.left) || (w.bottom && w.right);
}

export function hasAnyWall(puzzle, r, c) {
  const w = getCellWalls(puzzle, r, c);
  return w.top || w.right || w.bottom || w.left;
}

export function hasWindow(puzzle, r, c) {
  return (puzzle.windows || []).some((win) => win.r === r && win.c === c);
}

export function getCellWindows(puzzle, r, c) {
  const sides = { top: false, right: false, bottom: false, left: false };
  for (const win of puzzle.windows || []) {
    if (win.r === r && win.c === c) sides[win.side] = true;
  }
  return sides;
}

export function isBesideObject(puzzle, r, c, objType) {
  const room = getRoomId(puzzle, r, c);
  const dirs = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ];
  for (const [dr, dc] of dirs) {
    const nr = r + dr;
    const nc = c + dc;
    if (nr < 0 || nc < 0 || nr >= puzzle.size || nc >= puzzle.size) continue;
    if (getRoomId(puzzle, nr, nc) !== room) continue;
    const obj = getObjectAt(puzzle, nr, nc);
    if (obj && obj.type === objType) return true;
  }
  return false;
}

export function isDiagonalToObject(puzzle, r, c, objType) {
  const room = getRoomId(puzzle, r, c);
  const dirs = [
    [-1, -1],
    [-1, 1],
    [1, -1],
    [1, 1],
  ];
  for (const [dr, dc] of dirs) {
    const nr = r + dr;
    const nc = c + dc;
    if (nr < 0 || nc < 0 || nr >= puzzle.size || nc >= puzzle.size) continue;
    if (getRoomId(puzzle, nr, nc) !== room) continue;
    const obj = getObjectAt(puzzle, nr, nc);
    if (obj && obj.type === objType) return true;
  }
  return false;
}

export function isUnaryConstraint(constraint) {
  return [
    "inRoom",
    "notInRoom",
    "onObject",
    "notOnObject",
    "besideObject",
    "notBesideObject",
    "inCorner",
    "notInCorner",
    "notBesideWall",
    "besideWall",
    "byWindow",
    "diagonalToObject",
    "inRow",
    "inCol",
  ].includes(constraint.type);
}

export function matchesUnaryConstraint(puzzle, constraint, r, c) {
  const room = getRoomId(puzzle, r, c);
  const obj = getObjectAt(puzzle, r, c);
  switch (constraint.type) {
    case "inRoom":
      return room === constraint.room;
    case "notInRoom":
      return room !== constraint.room;
    case "onObject":
      return Boolean(obj && obj.type === constraint.object);
    case "notOnObject":
      return !(obj && obj.type === constraint.object);
    case "besideObject":
      return isBesideObject(puzzle, r, c, constraint.object);
    case "notBesideObject":
      return !isBesideObject(puzzle, r, c, constraint.object);
    case "inCorner":
      return isCorner(puzzle, r, c);
    case "notInCorner":
      return !isCorner(puzzle, r, c);
    case "besideWall":
      return hasAnyWall(puzzle, r, c);
    case "notBesideWall":
      return !hasAnyWall(puzzle, r, c);
    case "byWindow":
      return hasWindow(puzzle, r, c);
    case "diagonalToObject":
      return isDiagonalToObject(puzzle, r, c, constraint.object);
    case "inRow":
      return r === constraint.row;
    case "inCol":
      return c === constraint.col;
    default:
      return true;
  }
}

export function getUnaryCandidates(puzzle, char) {
  const list = [];
  for (let r = 0; r < puzzle.size; r++) {
    for (let c = 0; c < puzzle.size; c++) {
      if (!isOccupiable(puzzle, r, c)) continue;
      let ok = true;
      for (const con of char.constraints || []) {
        if (isUnaryConstraint(con) && !matchesUnaryConstraint(puzzle, con, r, c)) {
          ok = false;
          break;
        }
      }
      if (ok) list.push({ r, c });
    }
  }
  return list;
}

function checkDirection(posA, posB, dir) {
  switch (dir) {
    case "north":
      return posA.r < posB.r;
    case "south":
      return posA.r > posB.r;
    case "west":
      return posA.c < posB.c;
    case "east":
      return posA.c > posB.c;
    default:
      return true;
  }
}

function isBesideCell(puzzle, posA, posB) {
  const roomA = getRoomId(puzzle, posA.r, posA.c);
  const roomB = getRoomId(puzzle, posB.r, posB.c);
  if (roomA !== roomB) return false;
  return Math.abs(posA.r - posB.r) + Math.abs(posA.c - posB.c) === 1;
}

function checkPartialRelational(puzzle, charId, pos, assignment, roomCount, aloneRooms) {
  const myRoom = getRoomId(puzzle, pos.r, pos.c);

  // Victim room cannot hold more than 2 people
  const victim = puzzle.characters.find((ch) => ch.isVictim);
  const victimPos = victim ? assignment[victim.id] : null;
  if (victim) {
    if (charId === victim.id) {
      if ((roomCount.get(myRoom) || 0) >= 2) return false;
    } else if (victimPos && getRoomId(puzzle, victimPos.r, victimPos.c) === myRoom) {
      if ((roomCount.get(myRoom) || 0) >= 2) return false;
    }
  }

  // Nobody else can enter a room marked alone
  if (aloneRooms.has(myRoom)) return false;

  const ch = puzzle.characters.find((x) => x.id === charId);
  for (const con of ch.constraints || []) {
    if (con.type === "aloneInRoom") {
      if ((roomCount.get(myRoom) || 0) > 0) return false;
    } else if (con.type === "inSameRoomAs") {
      const other = assignment[con.target];
      if (other && getRoomId(puzzle, other.r, other.c) !== myRoom) return false;
    } else if (con.type === "notInSameRoomAs") {
      const other = assignment[con.target];
      if (other && getRoomId(puzzle, other.r, other.c) === myRoom) return false;
    } else if (con.type === "besidePerson") {
      const other = assignment[con.target];
      if (other && !isBesideCell(puzzle, pos, other)) return false;
    } else if (con.type === "directionFrom") {
      const other = assignment[con.target];
      if (other && !checkDirection(pos, other, con.dir)) return false;
    }
  }

  // Check reverse constraints from already assigned characters
  for (const other of puzzle.characters) {
    if (other.id === charId) continue;
    const otherPos = assignment[other.id];
    if (!otherPos) continue;
    const otherRoom = getRoomId(puzzle, otherPos.r, otherPos.c);
    for (const con of other.constraints || []) {
      if (con.type === "inSameRoomAs" && con.target === charId) {
        if (otherRoom !== myRoom) return false;
      } else if (con.type === "notInSameRoomAs" && con.target === charId) {
        if (otherRoom === myRoom) return false;
      } else if (con.type === "besidePerson" && con.target === charId) {
        if (!isBesideCell(puzzle, otherPos, pos)) return false;
      } else if (con.type === "directionFrom" && con.target === charId) {
        if (!checkDirection(otherPos, pos, con.dir)) return false;
      }
    }
  }

  return true;
}

export function getKillerId(puzzle, solution) {
  const victim = puzzle.characters.find((c) => c.isVictim);
  if (!victim || !solution[victim.id]) return null;
  const vPos = solution[victim.id];
  const vRoom = getRoomId(puzzle, vPos.r, vPos.c);
  const roommates = puzzle.characters.filter(
    (c) => !c.isVictim && solution[c.id] && getRoomId(puzzle, solution[c.id].r, solution[c.id].c) === vRoom
  );
  return roommates.length === 1 ? roommates[0].id : null;
}

export function solvePuzzle(puzzle, { maxSolutions = 2 } = {}) {
  const n = puzzle.size;
  const chars = puzzle.characters;
  const victim = chars.find((c) => c.isVictim);
  const unaryMap = new Map();
  for (const ch of chars) {
    const cands = getUnaryCandidates(puzzle, ch);
    if (cands.length === 0) return { solutions: [], killerId: null };
    unaryMap.set(ch.id, cands);
  }

  const usedRow = new Array(n).fill(false);
  const usedCol = new Array(n).fill(false);
  const roomCount = new Map();
  const aloneRooms = new Set();
  const assignment = {};
  const solutions = [];

  function hasAloneConstraint(ch) {
    return (ch.constraints || []).some((con) => con.type === "aloneInRoom");
  }

  function backtrack(assignedCount) {
    if (solutions.length >= maxSolutions) return;
    if (assignedCount === chars.length) {
      if (victim) {
        const vPos = assignment[victim.id];
        const vRoom = getRoomId(puzzle, vPos.r, vPos.c);
        if ((roomCount.get(vRoom) || 0) !== 2) return;
      }
      solutions.push({ ...assignment });
      return;
    }

    // MRV selection
    let bestChar = null;
    let bestCands = null;

    for (const ch of chars) {
      if (assignment[ch.id]) continue;
      const base = unaryMap.get(ch.id);
      const valid = [];
      for (const pos of base) {
        if (usedRow[pos.r] || usedCol[pos.c]) continue;
        if (checkPartialRelational(puzzle, ch.id, pos, assignment, roomCount, aloneRooms)) {
          valid.push(pos);
        }
      }
      if (valid.length === 0) return;
      if (!bestCands || valid.length < bestCands.length) {
        bestCands = valid;
        bestChar = ch;
        if (valid.length === 1) break;
      }
    }

    const isAlone = hasAloneConstraint(bestChar);
    for (const pos of bestCands) {
      if (solutions.length >= maxSolutions) return;
      const room = getRoomId(puzzle, pos.r, pos.c);
      assignment[bestChar.id] = pos;
      usedRow[pos.r] = true;
      usedCol[pos.c] = true;
      roomCount.set(room, (roomCount.get(room) || 0) + 1);
      if (isAlone) aloneRooms.add(room);

      backtrack(assignedCount + 1);

      delete assignment[bestChar.id];
      usedRow[pos.r] = false;
      usedCol[pos.c] = false;
      roomCount.set(room, (roomCount.get(room) || 1) - 1);
      if (isAlone) aloneRooms.delete(room);
    }
  }

  backtrack(0);
  const killerId = solutions.length > 0 ? getKillerId(puzzle, solutions[0]) : null;
  return { solutions, killerId };
}

export function checkPlayerProgress(puzzle, placements) {
  const conflicts = [];
  const conflictCells = new Set();
  const byRow = new Map();
  const byCol = new Map();

  for (const [charId, pos] of Object.entries(placements)) {
    if (!pos) continue;
    const ch = puzzle.characters.find((c) => c.id === charId);
    if (!ch) continue;

    if (!isOccupiable(puzzle, pos.r, pos.c)) {
      conflicts.push({
        type: "blocked",
        charId,
        message: `${ch.name} não pode ficar sobre este objeto.`,
      });
      conflictCells.add(`${pos.r},${pos.c}`);
    }

    if (byRow.has(pos.r)) {
      const other = byRow.get(pos.r);
      conflicts.push({
        type: "row",
        charId,
        otherId: other.charId,
        message: `${other.name} e ${ch.name} estão na mesma linha.`,
      });
      conflictCells.add(`${pos.r},${pos.c}`);
      conflictCells.add(`${other.r},${other.c}`);
    } else {
      byRow.set(pos.r, { charId, name: ch.name, r: pos.r, c: pos.c });
    }

    if (byCol.has(pos.c)) {
      const other = byCol.get(pos.c);
      conflicts.push({
        type: "col",
        charId,
        otherId: other.charId,
        message: `${other.name} e ${ch.name} estão na mesma coluna.`,
      });
      conflictCells.add(`${pos.r},${pos.c}`);
      conflictCells.add(`${other.r},${other.c}`);
    } else {
      byCol.set(pos.c, { charId, name: ch.name, r: pos.r, c: pos.c });
    }
  }

  return { conflicts, conflictCells };
}

export function getSmartHint(puzzle, placements, solution) {
  const chars = puzzle.characters;

  // 1. Flag any wrong placement first
  for (const ch of chars) {
    const p = placements[ch.id];
    if (!p) continue;
    const s = solution[ch.id];
    if (s && (p.r !== s.r || p.c !== s.c)) {
      return {
        type: "correction",
        charId: ch.id,
        text: `Revise a posição de ${ch.name}. Há uma contradição com as pistas ou com a grade.`,
      };
    }
  }

  // 2. Find unplaced character with smallest candidate pool
  const usedRows = new Set(Object.values(placements).filter(Boolean).map((p) => p.r));
  const usedCols = new Set(Object.values(placements).filter(Boolean).map((p) => p.c));

  let target = null;
  let bestCount = Infinity;

  for (const ch of chars) {
    if (placements[ch.id]) continue;
    const cands = getUnaryCandidates(puzzle, ch).filter(
      (pos) => !usedRows.has(pos.r) && !usedCols.has(pos.c)
    );
    if (cands.length < bestCount) {
      bestCount = cands.length;
      target = ch;
    }
  }

  if (!target) {
    return {
      type: "ready",
      text: "Todos os personagens foram posicionados. Procure quem dividiu o cômodo com a vítima e faça sua acusação.",
    };
  }

  const solPos = solution[target.id];
  if (target.isVictim) {
    return {
      type: "deduce",
      charId: target.id,
      text: `Falta apenas posicionar a vítima (${target.name}). Ela ocupa a única linha e coluna livres restantes.`,
    };
  }

  const roomName = getRoomName(puzzle, getRoomId(puzzle, solPos.r, solPos.c));
  if (bestCount === 1) {
    return {
      type: "deduce",
      charId: target.id,
      text: `${target.name} só tem 1 casa válida agora. Pista: "${target.clue}"`,
    };
  }

  return {
    type: "deduce",
    charId: target.id,
    text: `Olhe para ${target.name} (${bestCount} opções livres). Pista: "${target.clue}" Dica extra: está no ambiente ${roomName}.`,
  };
}
