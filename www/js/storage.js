const STORAGE_KEY = "planta-do-crime:v1";

function defaultState() {
  return {
    solved: {}, // caseId -> { timeSec, hints, solvedAt }
    boards: {}, // caseId -> { placements, crosses, notes, elapsedSec, hints }
    generatedPuzzles: {}, // caseId -> puzzle object
    dailyStreak: { count: 0, lastDate: null },
    lastCaseId: "caso-01",
    autoX: true,
  };
}

export function loadStore() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw);
    return { ...defaultState(), ...parsed };
  } catch {
    return defaultState();
  }
}

export function saveStore(store) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // armazenamento indisponivel (ex: modo privado)
  }
}

export function saveGeneratedPuzzle(store, puzzle) {
  if (!puzzle || !puzzle.generated) return;
  if (!store.generatedPuzzles) store.generatedPuzzles = {};
  store.generatedPuzzles[puzzle.id] = puzzle;
  const keys = Object.keys(store.generatedPuzzles);
  if (keys.length > 10) {
    delete store.generatedPuzzles[keys[0]];
  }
  saveStore(store);
}

export function markCaseSolved(store, caseId, timeSec, hints, isDaily = false, dateKey = null) {
  const prev = store.solved[caseId];
  store.solved[caseId] = {
    timeSec: prev ? Math.min(prev.timeSec, timeSec) : timeSec,
    hints: prev ? Math.min(prev.hints, hints) : hints,
    solvedAt: new Date().toISOString(),
  };

  if (isDaily && dateKey && store.dailyStreak.lastDate !== dateKey) {
    const prevDate = store.dailyStreak.lastDate;
    let continues = false;
    if (prevDate) {
      const a = new Date(`${prevDate}T12:00:00`);
      const b = new Date(`${dateKey}T12:00:00`);
      const diffDays = Math.round((b - a) / 86400000);
      continues = diffDays === 1;
    }
    store.dailyStreak = {
      count: continues ? store.dailyStreak.count + 1 : 1,
      lastDate: dateKey,
    };
  }
  saveStore(store);
}
