import {
  OBJECT_META,
  getRoomId,
  getRoomName,
  isCorner,
  hasAnyWall,
  hasWindow,
  isBesideObject,
  isDiagonalToObject,
  getObjectAt,
  solvePuzzle,
} from "./engine.js";

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function shuffle(arr, rng) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const NAMES_POOL = [
  "Alice",
  "Bruno",
  "Clara",
  "Diego",
  "Elena",
  "Fabio",
  "Gabi",
  "Henrique",
  "Inês",
  "Lucas",
  "Marina",
  "Nuno",
  "Olivia",
  "Pedro",
  "Renata",
  "Tiago",
];

const ROOM_NAMES_POOL = [
  "Sala",
  "Cozinha",
  "Quarto",
  "Escritório",
  "Hall",
  "Varanda",
  "Biblioteca",
  "Jardim",
  "Estúdio",
  "Copa",
];

const ROOM_TONES = ["a", "b", "c", "d", "e", "f"];
const OCCUPIABLE_OBJS = ["chair", "bed", "sofa", "rug"];
const BLOCKED_OBJS = ["plant", "tv", "table", "shelf", "stereo"];

const CASE_TITLES = [
  "Último Drink no Terraço",
  "A Chave Sob o Tapete",
  "Silêncio no Corredor",
  "Depois da Meia-Noite",
  "Álibi Quebrado",
  "Sombras na Escada",
  "O Bilhete Dobrado",
  "Café Frio na Mesa",
  "Porta Entreaberta",
  "Luz Acesa no Fundo",
];

function buildRoomRectangles(size, rng) {
  const grid = Array.from({ length: size }, () => Array(size).fill("r0"));
  const rooms = [];
  const names = shuffle(ROOM_NAMES_POOL, rng);

  if (size <= 6) {
    const rSplit = 2 + Math.floor(rng() * 2); // 2 or 3
    const cSplitTop = 2 + Math.floor(rng() * 3); // 2..4
    const cSplitBot = 2 + Math.floor(rng() * 3); // 2..4
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (r < rSplit) grid[r][c] = c < cSplitTop ? "r0" : "r1";
        else grid[r][c] = c < cSplitBot ? "r2" : "r3";
      }
    }
    for (let i = 0; i < 4; i++) {
      rooms.push({ id: `r${i}`, name: names[i], tone: ROOM_TONES[i % ROOM_TONES.length] });
    }
  } else {
    // 7x7 or 8x8: 6 rooms across 2 horizontal bands of 3 columns
    const rSplit = 3 + Math.floor(rng() * (size - 5)); // 3 or 4
    const pickCols = () => {
      const c1 = 2 + Math.floor(rng() * 2); // 2 or 3
      const c2 = c1 + 2 + Math.floor(rng() * Math.max(1, size - c1 - 3));
      return [c1, Math.min(c2, size - 2)];
    };
    const [t1, t2] = pickCols();
    const [b1, b2] = pickCols();
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (r < rSplit) {
          grid[r][c] = c < t1 ? "r0" : c < t2 ? "r1" : "r2";
        } else {
          grid[r][c] = c < b1 ? "r3" : c < b2 ? "r4" : "r5";
        }
      }
    }
    for (let i = 0; i < 6; i++) {
      rooms.push({ id: `r${i}`, name: names[i], tone: ROOM_TONES[i % ROOM_TONES.length] });
    }
  }

  return { roomGrid: grid, rooms };
}

function makeRoomPhrase(name) {
  const lower = name.toLowerCase();
  const feminine = ["sala", "cozinha", "varanda", "biblioteca", "copa"].includes(lower);
  return feminine ? `na ${name}` : `no ${name}`;
}

function makeCandidateClues(puzzle, ch, pos, allPositions, chars) {
  const candidates = [];
  const room = getRoomId(puzzle, pos.r, pos.c);
  const roomName = getRoomName(puzzle, room);
  const obj = getObjectAt(puzzle, pos.r, pos.c);
  const roomOccupants = Object.entries(allPositions).filter(
    ([id, p]) => id !== ch.id && getRoomId(puzzle, p.r, p.c) === room
  );

  // Room clue
  candidates.push({
    score: 2,
    constraints: [{ type: "inRoom", room }],
    clue: `Estava ${makeRoomPhrase(roomName)}.`,
  });

  // On occupiable object
  if (obj && OBJECT_META[obj.type]?.occupiable) {
    const meta = OBJECT_META[obj.type];
    candidates.push({
      score: 4,
      constraints: [{ type: "onObject", object: obj.type }],
      clue: `Estava em ${meta.article} ${meta.label}.`,
    });
    candidates.push({
      score: 6,
      constraints: [
        { type: "inRoom", room },
        { type: "onObject", object: obj.type },
      ],
      clue: `Estava em ${meta.article} ${meta.label} ${makeRoomPhrase(roomName)}.`,
    });
  }

  // Beside blocked or occupiable objects in same room
  for (const type of [...BLOCKED_OBJS, ...OCCUPIABLE_OBJS]) {
    if (isBesideObject(puzzle, pos.r, pos.c, type)) {
      const meta = OBJECT_META[type];
      candidates.push({
        score: 5,
        constraints: [{ type: "besideObject", object: type }],
        clue: `Estava junto de ${meta.article} ${meta.label}.`,
      });
      if (obj && OBJECT_META[obj.type]?.occupiable && obj.type !== type) {
        const myMeta = OBJECT_META[obj.type];
        candidates.push({
          score: 7,
          constraints: [
            { type: "onObject", object: obj.type },
            { type: "besideObject", object: type },
          ],
          clue: `Estava em ${myMeta.article} ${myMeta.label}, junto de ${meta.article} ${meta.label}.`,
        });
      }
    }
  }

  // Window clue
  if (hasWindow(puzzle, pos.r, pos.c)) {
    candidates.push({
      score: 5,
      constraints: [{ type: "byWindow" }],
      clue: "Estava na frente de uma janela.",
    });
  }

  // Corner & wall clues
  if (isCorner(puzzle, pos.r, pos.c)) {
    candidates.push({
      score: 4,
      constraints: [{ type: "inCorner" }],
      clue: "Estava em um canto.",
    });
  } else if (!hasAnyWall(puzzle, pos.r, pos.c)) {
    candidates.push({
      score: 5,
      constraints: [{ type: "notBesideWall" }],
      clue: "Não estava junto de uma parede.",
    });
  }

  // Alone in room
  if (roomOccupants.length === 0) {
    candidates.push({
      score: 4,
      constraints: [{ type: "aloneInRoom" }],
      clue: "Estava sozinho(a) no ambiente.",
    });
    candidates.push({
      score: 6,
      constraints: [
        { type: "inRoom", room },
        { type: "aloneInRoom" },
      ],
      clue: `Estava sozinho(a) ${makeRoomPhrase(roomName)}.`,
    });
  }

  // Diagonal to plant or tv
  for (const type of ["plant", "tv", "table"]) {
    if (isDiagonalToObject(puzzle, pos.r, pos.c, type)) {
      const meta = OBJECT_META[type];
      candidates.push({
        score: 3,
        constraints: [{ type: "diagonalToObject", object: type }],
        clue: `Estava na diagonal de ${meta.article} ${meta.label}.`,
      });
    }
  }

  // Relational directional clue (non-victim target)
  const others = chars.filter((x) => x.id !== ch.id && !x.isVictim);
  for (const other of others) {
    const op = allPositions[other.id];
    if (pos.r < op.r) {
      candidates.push({
        score: 3,
        constraints: [{ type: "directionFrom", target: other.id, dir: "north" }],
        clue: `Estava ao norte de ${other.name}.`,
      });
    } else if (pos.r > op.r) {
      candidates.push({
        score: 3,
        constraints: [{ type: "directionFrom", target: other.id, dir: "south" }],
        clue: `Estava ao sul de ${other.name}.`,
      });
    }
    if (pos.c < op.c) {
      candidates.push({
        score: 3,
        constraints: [{ type: "directionFrom", target: other.id, dir: "west" }],
        clue: `Estava a oeste de ${other.name}.`,
      });
    } else if (pos.c > op.c) {
      candidates.push({
        score: 3,
        constraints: [{ type: "directionFrom", target: other.id, dir: "east" }],
        clue: `Estava a leste de ${other.name}.`,
      });
    }
    if (getRoomId(puzzle, op.r, op.c) !== room && roomOccupants.length > 0) {
      candidates.push({
        score: 2,
        constraints: [{ type: "notInSameRoomAs", target: other.id }],
        clue: `Não estava no mesmo ambiente que ${other.name}.`,
      });
    }
  }

  // Fallback combined row/room hints only if absolutely needed (kept low priority)
  candidates.push({
    score: 1,
    constraints: [
      { type: "inRoom", room },
      { type: "inRow", row: pos.r },
    ],
    clue: `Estava na linha ${pos.r + 1}, ${makeRoomPhrase(roomName)}.`,
  });
  candidates.push({
    score: 1,
    constraints: [
      { type: "inRoom", room },
      { type: "inCol", col: pos.c },
    ],
    clue: `Estava na coluna ${pos.c + 1}, ${makeRoomPhrase(roomName)}.`,
  });

  return candidates;
}

export function generatePuzzle({ size = 6, seed = Date.now(), label = null, id = null } = {}) {
  const numericSeed = typeof seed === "string" ? hashString(seed) : seed >>> 0;
  const rng = mulberry32(numericSeed);

  for (let attempt = 0; attempt < 40; attempt++) {
    const { roomGrid, rooms } = buildRoomRectangles(size, rng);

    // Random permutation of columns for rows 0..size-1
    const cols = shuffle(
      Array.from({ length: size }, (_, i) => i),
      rng
    );
    const positions = cols.map((c, r) => ({ r, c }));

    // Count occupants per room and require at least one room with exactly 2 people
    const byRoom = new Map();
    for (const rm of rooms) byRoom.set(rm.id, []);
    positions.forEach((p, idx) => byRoom.get(roomGrid[p.r][p.c]).push(idx));

    const validCrimeRooms = rooms.filter((rm) => byRoom.get(rm.id).length === 2);
    if (validCrimeRooms.length === 0) continue;

    const crimeRoom = validCrimeRooms[Math.floor(rng() * validCrimeRooms.length)];
    const [victimIdx, killerIdx] = shuffle(byRoom.get(crimeRoom.id), rng);

    // Pick character names with unique initials!
    const pickedNames = [];
    const usedInitials = new Set();
    for (const nm of shuffle(NAMES_POOL, rng)) {
      const init = nm[0].toUpperCase();
      if (usedInitials.has(init)) continue;
      usedInitials.add(init);
      pickedNames.push(nm);
      if (pickedNames.length === size) break;
    }
    pickedNames.sort((a, b) => a.localeCompare(b));

    const characters = pickedNames.map((name, idx) => ({
      id: `c${idx}`,
      name,
      initial: name[0].toUpperCase(),
      isVictim: idx === victimIdx,
      clue:
        idx === victimIdx
          ? "A vítima. Estava no último quadrado livre, sozinha com o(a) assassino(a)."
          : "",
      constraints: [],
    }));

    // Assign solution positions
    const allPositions = {};
    const occupiedSet = new Set();
    positions.forEach((p, idx) => {
      allPositions[characters[idx].id] = p;
      occupiedSet.add(`${p.r},${p.c}`);
    });

    // Place furniture: occupiable on some occupied + empty, blocked ONLY on empty
    // On Especialista (size >= 8), add extra duplicate furniture so single-object clues are not free giveaways
    const objects = [];
    const usedObjCells = new Set();
    const numOcc = size >= 8 ? 5 : Math.max(2, Math.floor(size * 0.65));
    const numBlk = size >= 8 ? 9 : Math.max(4, Math.floor(size * 1.1));

    const occTargets = shuffle(positions, rng).slice(0, Math.min(numOcc, positions.length));
    for (const p of occTargets) {
      const key = `${p.r},${p.c}`;
      if (usedObjCells.has(key)) continue;
      usedObjCells.add(key);
      objects.push({
        r: p.r,
        c: p.c,
        type: OCCUPIABLE_OBJS[Math.floor(rng() * OCCUPIABLE_OBJS.length)],
      });
    }

    const emptyCells = [];
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const key = `${r},${c}`;
        if (!occupiedSet.has(key)) emptyCells.push({ r, c });
      }
    }

    // Place extra occupiable decoys on empty cells (more on Especialista)
    const decoyTarget = size >= 8 ? 5 : 2;
    const decoyCells = shuffle(emptyCells, rng);
    let added = 0;
    for (const p of decoyCells) {
      const key = `${p.r},${p.c}`;
      if (usedObjCells.has(key)) continue;
      if (added < decoyTarget) {
        usedObjCells.add(key);
        objects.push({
          r: p.r,
          c: p.c,
          type: OCCUPIABLE_OBJS[Math.floor(rng() * OCCUPIABLE_OBJS.length)],
        });
        added++;
      } else if (objects.length < numOcc + numBlk + decoyTarget) {
        usedObjCells.add(key);
        objects.push({
          r: p.r,
          c: p.c,
          type: BLOCKED_OBJS[Math.floor(rng() * BLOCKED_OBJS.length)],
        });
      } else {
        break;
      }
    }

    // Place 3 to 6 outer windows (more windows on Especialista so window clues stay ambiguous)
    const borderCells = [];
    for (let i = 0; i < size; i++) {
      borderCells.push({ r: 0, c: i, side: "top" });
      borderCells.push({ r: size - 1, c: i, side: "bottom" });
      borderCells.push({ r: i, c: 0, side: "left" });
      borderCells.push({ r: i, c: size - 1, side: "right" });
    }
    const windows = [];
    const seenWin = new Set();
    const winTarget = size >= 8 ? 6 : 3;
    for (const wc of shuffle(borderCells, rng)) {
      const key = `${wc.r},${wc.c}`;
      if (seenWin.has(key)) continue;
      seenWin.add(key);
      windows.push(wc);
      if (windows.length >= winTarget) break;
    }

    const puzzle = {
      id: id || `gen-${size}-${numericSeed}`,
      number: label || "Extra",
      title: CASE_TITLES[numericSeed % CASE_TITLES.length],
      subtitle: "Um caso novo montado por lógica pura. Encontre quem dividiu o ambiente com a vítima.",
      difficulty: size >= 8 ? "Especialista" : size === 7 ? "Avançado" : "Intermediário",
      size,
      rooms,
      roomGrid,
      objects,
      windows,
      characters,
      generated: true,
    };

    // Assign initial clue to every non-victim (on Especialista, prefer relational/ambiguous clues over easy giveaways)
    const candidatePools = new Map();
    for (const ch of characters) {
      if (ch.isVictim) continue;
      const pool = makeCandidateClues(puzzle, ch, allPositions[ch.id], allPositions, characters);
      const filtered = size >= 8
        ? pool.filter((c) => c.constraints.every((con) => con.type !== "inRow" && con.type !== "inCol"))
        : pool;
      const activePool = filtered.length > 0 ? filtered : pool;
      const natural = shuffle(
        activePool.filter((c) => c.score >= 3),
        rng
      ).sort((a, b) => (size >= 8 ? a.score - b.score : b.score - a.score));
      const fallback = shuffle(
        pool.filter((c) => c.score < 3),
        rng
      ).sort((a, b) => b.score - a.score);
      const combined = [...natural, ...fallback];
      candidatePools.set(ch.id, combined);

      const start = combined[0];
      ch.constraints = start.constraints;
      ch.clue = start.clue;
      ch._used = new Set([start.clue]);
    }

    // Check uniqueness and greedily tighten clues using the solver
    let res = solvePuzzle(puzzle, { maxSolutions: 2 });
    let guard = 0;
    while (res.solutions.length > 1 && guard < size * 2 + 4) {
      guard++;
      const [s1, s2] = res.solutions;
      // Pick a non-victim character where s1 and s2 disagree
      const differing = characters.filter(
        (ch) => !ch.isVictim && (s1[ch.id].r !== s2[ch.id].r || s1[ch.id].c !== s2[ch.id].c)
      );
      if (differing.length === 0) break;

      let upgraded = false;
      for (const ch of shuffle(differing, rng)) {
        const pool = candidatePools.get(ch.id) || [];
        // Prefer clues that eliminate the wrong solution!
        const wrongSol =
          s1[ch.id].r !== allPositions[ch.id].r || s1[ch.id].c !== allPositions[ch.id].c ? s1 : s2;
        const test = pool.find((opt) => {
          if (ch._used.has(opt.clue)) return false;
          const prevC = ch.constraints;
          const prevT = ch.clue;
          ch.constraints = [...prevC, ...opt.constraints];
          ch.clue = `${prevT} ${opt.clue}`;
          const check = solvePuzzle({ ...puzzle, characters }, { maxSolutions: 2 });
          const stillHasWrong = check.solutions.some((sol) =>
            characters.every((c) => sol[c.id].r === wrongSol[c.id].r && sol[c.id].c === wrongSol[c.id].c)
          );
          if (!stillHasWrong && check.solutions.length >= 1) {
            ch._used.add(opt.clue);
            res = check;
            return true;
          }
          ch.constraints = prevC;
          ch.clue = prevT;
          return false;
        });
        if (test) {
          upgraded = true;
          break;
        }
      }
      if (!upgraded) break;
    }

    // Clean helper properties and validate exact uniqueness
    for (const ch of characters) delete ch._used;

    if (res.solutions.length === 1 && res.killerId === characters[killerIdx].id) {
      return puzzle;
    }
  }

  throw new Error("Não foi possível gerar um enigma único neste seed.");
}

export function getDailyDateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getDailyPuzzle(dateStr = getDailyDateKey()) {
  const dayNum = hashString(`daily-murdoku-${dateStr}`);
  const size = dayNum % 3 === 0 ? 7 : 6;
  const puzzle = generatePuzzle({
    size,
    seed: `daily-${dateStr}`,
    label: "Diário",
    id: `daily-${dateStr}`,
  });
  puzzle.title = `Caso do Dia (${dateStr.split("-").reverse().join("/")})`;
  puzzle.subtitle = "O mesmo mistério para todos hoje. Resolva sem palpites e mantenha sua sequência.";
  puzzle.isDaily = true;
  return puzzle;
}
