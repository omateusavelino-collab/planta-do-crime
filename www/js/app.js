import { CAMPAIGN_CASES } from "./campaign.js";
import { generatePuzzle, getDailyDateKey, getDailyPuzzle } from "./generator.js";
import {
  OBJECT_META,
  getObjectAt,
  getRoomId,
  getCellWalls,
  getCellWindows,
  isOccupiable,
  solvePuzzle,
  checkPlayerProgress,
  getSmartHint,
} from "./engine.js";
import { objectIcon, conceptDiagram } from "./icons.js";
import { loadStore, saveStore, saveGeneratedPuzzle, markCaseSolved } from "./storage.js";

const store = loadStore();

let currentView = "cover"; // "cover" | "game"
let currentPuzzle = null;
let currentSolution = null;
let currentKillerId = null;

let placements = {}; // charId -> { r, c }
let crosses = new Set(); // "r,c"
let notes = new Map(); // "r,c" -> Set(charId)
let history = [];
let activeCharId = null;
let mode = "place"; // "place" | "cross" | "note"
let hintCellKeys = new Set();
let hintsUsed = 0;
let elapsedSec = 0;
let timerId = null;
let solvedThisSession = false;

const el = {
  coverScreen: document.getElementById("cover-screen"),
  gameScreen: document.getElementById("game-screen"),
  coverSolved: document.getElementById("cover-solved"),
  coverStreak: document.getElementById("cover-streak"),
  coverPlayBtn: document.getElementById("btn-cover-play"),
  title: document.getElementById("case-title"),
  subtitle: document.getElementById("case-subtitle"),
  progress: document.getElementById("stat-progress"),
  timer: document.getElementById("stat-timer"),
  difficulty: document.getElementById("stat-difficulty"),
  conceptBand: document.getElementById("concept-band"),
  conceptIcon: document.getElementById("concept-icon"),
  conceptTitle: document.getElementById("concept-title"),
  conceptBody: document.getElementById("concept-body"),
  grid: document.getElementById("board-grid"),
  activeClueName: document.getElementById("active-clue-name"),
  activeClueText: document.getElementById("active-clue-text"),
  status: document.getElementById("status-line"),
  suspects: document.getElementById("suspect-list"),
  activeLabel: document.getElementById("active-char-label"),
  autoX: document.getElementById("toggle-autox"),
  undo: document.getElementById("btn-undo"),
  hint: document.getElementById("btn-hint"),
  reset: document.getElementById("btn-reset"),
  accuse: document.getElementById("btn-accuse"),
  casesDialog: document.getElementById("cases-dialog"),
  rulesDialog: document.getElementById("rules-dialog"),
  accuseDialog: document.getElementById("accuse-dialog"),
  caseList: document.getElementById("case-list"),
  dailyStreak: document.getElementById("daily-streak"),
  dailyStatus: document.getElementById("daily-status"),
  legendGrid: document.getElementById("legend-grid"),
  accuseIntro: document.getElementById("accuse-intro"),
  accuseList: document.getElementById("accuse-list"),
  accuseFeedback: document.getElementById("accuse-feedback"),
  accuseActions: document.getElementById("accuse-actions"),
  nextCaseBtn: document.getElementById("btn-next-case"),
};

function formatTime(sec) {
  const m = String(Math.floor(sec / 60)).padStart(2, "0");
  const s = String(sec % 60).padStart(2, "0");
  return `${m}:${s}`;
}

function setStatus(text, tone = "info") {
  el.status.textContent = text;
  el.status.classList.remove("is-error", "is-ok");
  if (tone === "error") el.status.classList.add("is-error");
  if (tone === "ok") el.status.classList.add("is-ok");
}

function anyDialogOpen() {
  return el.casesDialog.open || el.rulesDialog.open || el.accuseDialog.open;
}

function updateCoverStats() {
  const campaignSolved = CAMPAIGN_CASES.filter((c) => Boolean(store.solved[c.id])).length;
  el.coverSolved.textContent = `${campaignSolved}/${CAMPAIGN_CASES.length}`;
  el.coverStreak.textContent = `${store.dailyStreak.count} ${store.dailyStreak.count === 1 ? "dia" : "dias"}`;

  const savedBoard = store.boards[store.lastCaseId];
  const hasProgress = Boolean(savedBoard && Object.keys(savedBoard.placements || {}).length > 0);
  const lastCampaign = CAMPAIGN_CASES.find((c) => c.id === store.lastCaseId);
  if (hasProgress && lastCampaign) {
    el.coverPlayBtn.textContent = `Continuar ${lastCampaign.number}. ${lastCampaign.title}`;
  } else if (hasProgress && store.lastCaseId) {
    el.coverPlayBtn.textContent = "Continuar caso em andamento";
  } else {
    el.coverPlayBtn.textContent = "Começar a investigar";
  }
}

function showCover() {
  currentView = "cover";
  el.coverScreen.hidden = false;
  el.gameScreen.hidden = true;
  updateCoverStats();
  window.scrollTo({ top: 0 });
}

function showGame() {
  currentView = "game";
  el.coverScreen.hidden = true;
  el.gameScreen.hidden = false;
  window.scrollTo({ top: 0 });
}

function snapshot() {
  const notesObj = {};
  for (const [k, s] of notes.entries()) {
    notesObj[k] = [...s];
  }
  return {
    placements: JSON.parse(JSON.stringify(placements)),
    crosses: [...crosses],
    notes: notesObj,
  };
}

function restoreSnapshot(snap) {
  placements = snap.placements || {};
  crosses = new Set(snap.crosses || []);
  notes = new Map();
  for (const [k, arr] of Object.entries(snap.notes || {})) {
    notes.set(k, new Set(arr));
  }
}

function persistBoard() {
  if (!currentPuzzle) return;
  store.boards[currentPuzzle.id] = {
    ...snapshot(),
    elapsedSec,
    hintsUsed,
  };
  store.lastCaseId = currentPuzzle.id;
  saveStore(store);
}

function startTimer() {
  if (timerId) clearInterval(timerId);
  el.timer.textContent = formatTime(elapsedSec);
  timerId = setInterval(() => {
    if (currentView !== "game" || solvedThisSession || document.hidden || anyDialogOpen()) return;
    elapsedSec += 1;
    el.timer.textContent = formatTime(elapsedSec);
    if (elapsedSec % 15 === 0) persistBoard();
  }, 1000);
}

function getRoomLabelAnchors(puzzle) {
  const anchors = new Map(); // roomId -> { key, span }
  for (const rm of puzzle.rooms) {
    let bestRow = -1;
    let bestCol = -1;
    let bestSpan = 0;

    // Find top-most row of this room with longest horizontal span
    for (let r = 0; r < puzzle.size; r++) {
      let c = 0;
      while (c < puzzle.size) {
        if (getRoomId(puzzle, r, c) === rm.id) {
          const start = c;
          while (c < puzzle.size && getRoomId(puzzle, r, c) === rm.id) c++;
          const span = c - start;
          if (bestRow === -1) {
            bestRow = r;
            bestCol = start;
            bestSpan = span;
          }
          break;
        }
        c++;
      }
      if (bestRow !== -1) break;
    }

    if (bestRow !== -1) {
      anchors.set(rm.id, { key: `${bestRow},${bestCol}`, span: bestSpan });
    }
  }
  return anchors;
}

function loadPuzzle(puzzle, { openView = true } = {}) {
  currentPuzzle = puzzle;
  if (puzzle.generated && !puzzle.isDaily) {
    saveGeneratedPuzzle(store, puzzle);
  }

  const solved = solvePuzzle(puzzle, { maxSolutions: 2 });
  currentSolution = solved.solutions[0] || {};
  currentKillerId = solved.killerId;

  const saved = store.boards[puzzle.id];
  if (saved) {
    restoreSnapshot(saved);
    elapsedSec = saved.elapsedSec || 0;
    hintsUsed = saved.hintsUsed || 0;
  } else {
    placements = {};
    crosses = new Set();
    notes = new Map();
    elapsedSec = 0;
    hintsUsed = 0;
  }

  history = [];
  hintCellKeys = new Set();
  solvedThisSession = Boolean(store.solved[puzzle.id]);
  activeCharId =
    puzzle.characters.find((c) => !placements[c.id] && !c.isVictim)?.id ||
    puzzle.characters[0]?.id ||
    null;

  el.title.textContent = `${puzzle.number}. ${puzzle.title}.`;
  el.subtitle.textContent = puzzle.subtitle;
  el.difficulty.textContent = puzzle.difficulty;

  if (puzzle.conceptCard) {
    el.conceptBand.hidden = false;
    el.conceptIcon.innerHTML = conceptDiagram(puzzle.conceptCard.diagram);
    el.conceptTitle.textContent = `${puzzle.conceptCard.title}:`;
    el.conceptBody.textContent = puzzle.conceptCard.body;
  } else {
    el.conceptBand.hidden = true;
  }

  const activeChar = puzzle.characters.find((c) => c.id === activeCharId);
  setStatus(
    solvedThisSession
      ? "Caso já resolvido. Você pode revisar ou limpar para jogar de novo."
      : activeChar
        ? `Toque em uma casa livre para posicionar ${activeChar.name}.`
        : "Selecione um suspeito e toque em uma casa livre."
  );

  renderAll();
  startTimer();
  persistBoard();
  if (openView) showGame();
}

function pushHistory() {
  history.push(snapshot());
  if (history.length > 60) history.shift();
}

function applyAutoCrosses(r, c) {
  const n = currentPuzzle.size;
  for (let i = 0; i < n; i++) {
    if (i !== c) {
      const k = `${r},${i}`;
      const occupiedByOther = Object.values(placements).some((p) => p && p.r === r && p.c === i);
      if (!occupiedByOther && isOccupiable(currentPuzzle, r, i)) crosses.add(k);
    }
    if (i !== r) {
      const k = `${i},${c}`;
      const occupiedByOther = Object.values(placements).some((p) => p && p.r === i && p.c === c);
      if (!occupiedByOther && isOccupiable(currentPuzzle, i, c)) crosses.add(k);
    }
  }
}

function onCellClick(r, c) {
  const key = `${r},${c}`;
  hintCellKeys.clear();

  if (!isOccupiable(currentPuzzle, r, c)) {
    const obj = getObjectAt(currentPuzzle, r, c);
    const label = OBJECT_META[obj.type]?.label || "objeto";
    setStatus(`Casa bloqueada por ${OBJECT_META[obj.type]?.article || "um"} ${label}. Ninguém pode ficar aqui.`, "error");
    return;
  }

  if (mode === "cross") {
    pushHistory();
    const occupantId = Object.keys(placements).find(
      (id) => placements[id] && placements[id].r === r && placements[id].c === c
    );
    if (occupantId) {
      delete placements[occupantId];
    }
    if (crosses.has(key)) crosses.delete(key);
    else crosses.add(key);
    setStatus("");
    renderAll();
    persistBoard();
    return;
  }

  if (!activeCharId) {
    setStatus("Selecione um personagem na lista de pistas primeiro.", "error");
    return;
  }

  const ch = currentPuzzle.characters.find((x) => x.id === activeCharId);

  if (mode === "note") {
    pushHistory();
    if (!notes.has(key)) notes.set(key, new Set());
    const cellNotes = notes.get(key);
    if (cellNotes.has(ch.id)) cellNotes.delete(ch.id);
    else cellNotes.add(ch.id);
    if (cellNotes.size === 0) notes.delete(key);
    setStatus(`Nota atualizada para ${ch.name}.`);
    renderAll();
    persistBoard();
    return;
  }

  // mode === "place"
  pushHistory();
  const prev = placements[ch.id];
  const occupantId = Object.keys(placements).find(
    (id) => placements[id] && placements[id].r === r && placements[id].c === c
  );

  if (prev && prev.r === r && prev.c === c) {
    delete placements[ch.id];
    setStatus(`${ch.name} removido(a) da planta.`);
  } else {
    if (occupantId && occupantId !== ch.id) {
      delete placements[occupantId];
    }
    placements[ch.id] = { r, c };
    crosses.delete(key);
    notes.delete(key);
    if (store.autoX) applyAutoCrosses(r, c);

    const nextUnplaced = currentPuzzle.characters.find((x) => !placements[x.id]);
    if (nextUnplaced) activeCharId = nextUnplaced.id;

    const { conflicts } = checkPlayerProgress(currentPuzzle, placements);
    if (conflicts.length > 0) {
      setStatus(conflicts[0].message, "error");
    } else if (Object.keys(placements).length === currentPuzzle.characters.length) {
      setStatus("Todos posicionados. Toque em Acusar assassino.", "ok");
    } else {
      setStatus(`${ch.name} posicionado(a).`);
    }
  }

  renderAll();
  persistBoard();
}

function renderBoard() {
  const n = currentPuzzle.size;
  el.grid.style.gridTemplateColumns = `repeat(${n}, minmax(0, 1fr))`;
  el.grid.style.gridTemplateRows = `repeat(${n}, minmax(0, 1fr))`;

  const roomAnchors = getRoomLabelAnchors(currentPuzzle);
  const { conflictCells } = checkPlayerProgress(currentPuzzle, placements);
  const occupantByCell = new Map();
  for (const ch of currentPuzzle.characters) {
    const p = placements[ch.id];
    if (p) occupantByCell.set(`${p.r},${p.c}`, ch);
  }

  const frag = document.createDocumentFragment();
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      const key = `${r},${c}`;
      const roomId = getRoomId(currentPuzzle, r, c);
      const roomObj = currentPuzzle.rooms.find((rm) => rm.id === roomId);
      const walls = getCellWalls(currentPuzzle, r, c);
      const wins = getCellWindows(currentPuzzle, r, c);
      const obj = getObjectAt(currentPuzzle, r, c);
      const occ = occupantByCell.get(key);
      const blocked = !isOccupiable(currentPuzzle, r, c);

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "cell";
      btn.setAttribute("role", "gridcell");
      btn.dataset.tone = roomObj?.tone || "a";

      if (walls.top) btn.classList.add("wall-t");
      if (walls.right) btn.classList.add("wall-r");
      if (walls.bottom) btn.classList.add("wall-b");
      if (walls.left) btn.classList.add("wall-l");
      if (wins.top) btn.classList.add("win-t");
      if (wins.right) btn.classList.add("win-r");
      if (wins.bottom) btn.classList.add("win-b");
      if (wins.left) btn.classList.add("win-l");
      if (blocked) btn.classList.add("is-blocked");
      if (conflictCells.has(key)) btn.classList.add("is-conflict");
      if (hintCellKeys.has(key)) btn.classList.add("is-hint-target");

      const parts = [`Linha ${r + 1}, coluna ${c + 1}`, roomObj?.name || ""];
      if (obj) parts.push(OBJECT_META[obj.type]?.label || obj.type);
      if (occ) parts.push(`ocupado por ${occ.name}`);
      else if (crosses.has(key)) parts.push("riscado");
      btn.setAttribute("aria-label", parts.filter(Boolean).join(", "));

      const anchor = roomAnchors.get(roomId);
      if (anchor && anchor.key === key) {
        const tag = document.createElement("span");
        tag.className = "cell__room-tag";
        tag.style.setProperty("--room-span", String(anchor.span));
        tag.textContent = roomObj?.name || "";
        btn.appendChild(tag);
      }

      if (occ) {
        const token = document.createElement("span");
        token.className = `cell__token${occ.isVictim ? " is-victim" : ""}`;
        token.textContent = occ.initial;
        btn.appendChild(token);
      } else {
        if (obj) {
          const iconWrap = document.createElement("span");
          iconWrap.className = "cell__obj";
          iconWrap.innerHTML = objectIcon(obj.type, 20);
          btn.appendChild(iconWrap);
        }
        if (crosses.has(key)) {
          const xMark = document.createElement("span");
          xMark.className = "cell__cross";
          xMark.setAttribute("aria-hidden", "true");
          xMark.textContent = "X";
          btn.appendChild(xMark);
        } else if (notes.has(key)) {
          const nw = document.createElement("span");
          nw.className = "cell__notes";
          for (const cid of notes.get(key)) {
            const cObj = currentPuzzle.characters.find((x) => x.id === cid);
            if (!cObj) continue;
            const nEl = document.createElement("span");
            nEl.className = "cell__note";
            nEl.textContent = cObj.initial;
            nw.appendChild(nEl);
          }
          btn.appendChild(nw);
        }
      }

      btn.addEventListener("click", () => onCellClick(r, c));
      frag.appendChild(btn);
    }
  }

  el.grid.innerHTML = "";
  el.grid.appendChild(frag);
}

function renderActiveClueBar() {
  const active = currentPuzzle.characters.find((x) => x.id === activeCharId) || currentPuzzle.characters[0];
  if (!active) return;
  el.activeClueName.textContent = active.isVictim ? `${active.initial}. ${active.name} (Vítima)` : `${active.initial}. ${active.name}`;
  el.activeClueText.textContent = active.clue;
}

function renderSuspects() {
  const frag = document.createDocumentFragment();
  for (const ch of currentPuzzle.characters) {
    const pos = placements[ch.id];
    const row = document.createElement("button");
    row.type = "button";
    row.className = "suspect-row";
    row.setAttribute("role", "option");
    const isSelected = activeCharId === ch.id;
    row.setAttribute("aria-selected", String(isSelected));
    if (isSelected) row.classList.add("is-selected");
    if (ch.isVictim) row.classList.add("is-victim");

    const badge = document.createElement("span");
    badge.className = "suspect-row__badge";
    badge.textContent = ch.initial;

    const body = document.createElement("span");
    body.className = "suspect-row__body";
    const nm = document.createElement("span");
    nm.className = "suspect-row__name";
    nm.textContent = ch.isVictim ? `${ch.name} (Vítima)` : ch.name;
    const clue = document.createElement("span");
    clue.className = "suspect-row__clue";
    clue.textContent = ch.clue;
    body.appendChild(nm);
    body.appendChild(clue);

    const state = document.createElement("span");
    state.className = "suspect-row__state num";
    state.textContent = pos ? `L${pos.r + 1} C${pos.c + 1}` : "Livre";

    row.appendChild(badge);
    row.appendChild(body);
    row.appendChild(state);

    row.addEventListener("click", () => {
      activeCharId = ch.id;
      if (mode === "cross") setMode("place");
      else renderAll();
    });
    frag.appendChild(row);
  }

  el.suspects.innerHTML = "";
  el.suspects.appendChild(frag);

  const active = currentPuzzle.characters.find((x) => x.id === activeCharId);
  el.activeLabel.textContent = active ? `Ativo: ${active.name}` : "Selecione um nome abaixo";
  renderActiveClueBar();
}

function renderStats() {
  const placedCount = Object.values(placements).filter(Boolean).length;
  el.progress.textContent = `${placedCount}/${currentPuzzle.characters.length}`;
  el.undo.disabled = history.length === 0;
  el.autoX.checked = Boolean(store.autoX);
}

function renderAll() {
  renderBoard();
  renderSuspects();
  renderStats();
}

function setMode(nextMode) {
  mode = nextMode;
  document.querySelectorAll("[data-mode]").forEach((btn) => {
    const active = btn.dataset.mode === mode;
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-pressed", String(active));
  });
  renderAll();
}

function cycleActiveChar(delta) {
  const list = currentPuzzle.characters;
  if (!list.length) return;
  const idx = Math.max(0, list.findIndex((c) => c.id === activeCharId));
  const next = list[(idx + delta + list.length) % list.length];
  activeCharId = next.id;
  if (mode === "cross") setMode("place");
  else renderAll();
}

function selectDialogTab(tabId) {
  const tabs = [...document.querySelectorAll(".dialog-tab")];
  tabs.forEach((t) => {
    const active = t.id === tabId;
    t.classList.toggle("is-active", active);
    t.setAttribute("aria-selected", String(active));
    t.tabIndex = active ? 0 : -1;
    document.getElementById(t.getAttribute("aria-controls")).hidden = !active;
  });
}

function openCasesDialog(defaultTabId = "tab-campaign") {
  const listFrag = document.createDocumentFragment();
  for (const c of CAMPAIGN_CASES) {
    const li = document.createElement("li");
    li.className = "case-item";
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "case-item__btn";
    const solvedInfo = store.solved[c.id];

    const title = document.createElement("span");
    title.className = "case-item__title";
    title.textContent = `${c.number}. ${c.title}`;

    const meta = document.createElement("span");
    meta.className = `case-item__meta${solvedInfo ? " is-solved" : ""}`;
    meta.textContent = solvedInfo
      ? `Resolvido (${formatTime(solvedInfo.timeSec)})`
      : `${c.size}x${c.size}, ${c.difficulty}`;

    btn.appendChild(title);
    btn.appendChild(meta);
    btn.addEventListener("click", () => {
      loadPuzzle(c);
      el.casesDialog.close();
    });
    li.appendChild(btn);
    listFrag.appendChild(li);
  }
  el.caseList.innerHTML = "";
  el.caseList.appendChild(listFrag);

  const today = getDailyDateKey();
  const dailyDone = Boolean(store.solved[`daily-${today}`]);
  el.dailyStreak.textContent = `${store.dailyStreak.count} ${store.dailyStreak.count === 1 ? "dia" : "dias"}`;
  el.dailyStatus.textContent = dailyDone ? "Resolvido" : "Pendente";

  selectDialogTab(defaultTabId);
  el.casesDialog.showModal();
}

function renderLegend() {
  const items = [
    { key: "chair", text: "Poltrona (ocupável)" },
    { key: "bed", text: "Cama (ocupável)" },
    { key: "sofa", text: "Sofá (ocupável)" },
    { key: "rug", text: "Tapete (ocupável)" },
    { key: "plant", text: "Planta (bloqueia)" },
    { key: "table", text: "Mesa (bloqueia)" },
    { key: "shelf", text: "Estante (bloqueia)" },
    { key: "tv", text: "TV (bloqueia)" },
    { key: "stereo", text: "Som (bloqueia)" },
  ];
  const frag = document.createDocumentFragment();
  for (const item of items) {
    const li = document.createElement("li");
    li.className = "legend-item";
    const ic = document.createElement("span");
    ic.className = "legend-item__icon";
    ic.innerHTML = objectIcon(item.key, 18);
    const tx = document.createElement("span");
    tx.textContent = item.text;
    li.appendChild(ic);
    li.appendChild(tx);
    frag.appendChild(li);
  }
  el.legendGrid.innerHTML = "";
  el.legendGrid.appendChild(frag);
}

function openAccuseDialog() {
  const placedCount = Object.values(placements).filter(Boolean).length;
  const total = currentPuzzle.characters.length;
  const { conflicts } = checkPlayerProgress(currentPuzzle, placements);

  el.accuseFeedback.textContent = "";
  el.accuseFeedback.className = "accuse-feedback";
  el.accuseActions.hidden = true;
  el.accuseList.innerHTML = "";

  if (placedCount < total) {
    el.accuseIntro.textContent = `Você ainda posicionou ${placedCount} de ${total} personagens.`;
    el.accuseFeedback.textContent = "Complete a planta baixa antes de acusar o assassino. Assim não vale no chute!";
    el.accuseFeedback.className = "accuse-feedback is-error";
    el.accuseDialog.showModal();
    return;
  }

  if (conflicts.length > 0) {
    el.accuseIntro.textContent = "Há um conflito na planta que precisa ser corrigido.";
    el.accuseFeedback.textContent = conflicts[0].message;
    el.accuseFeedback.className = "accuse-feedback is-error";
    el.accuseDialog.showModal();
    return;
  }

  el.accuseIntro.textContent = "Escolha o suspeito que dividiu o ambiente com a vítima.";
  const frag = document.createDocumentFragment();
  for (const ch of currentPuzzle.characters) {
    if (ch.isVictim) continue;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "accuse-btn";
    btn.textContent = `${ch.initial}. ${ch.name}`;
    btn.addEventListener("click", () => handleAccusation(ch));
    frag.appendChild(btn);
  }
  el.accuseList.appendChild(frag);
  el.accuseDialog.showModal();
}

function handleAccusation(chosen) {
  const placedCount = Object.values(placements).filter(Boolean).length;
  const { conflicts } = checkPlayerProgress(currentPuzzle, placements);

  if (placedCount < currentPuzzle.characters.length || conflicts.length > 0) {
    el.accuseFeedback.textContent = "Complete a planta sem conflitos antes de acusar.";
    el.accuseFeedback.className = "accuse-feedback is-error";
    return;
  }

  if (chosen.id === currentKillerId) {
    solvedThisSession = true;
    markCaseSolved(
      store,
      currentPuzzle.id,
      elapsedSec,
      hintsUsed,
      Boolean(currentPuzzle.isDaily),
      currentPuzzle.isDaily ? getDailyDateKey() : null
    );
    const victim = currentPuzzle.characters.find((c) => c.isVictim);
    el.accuseFeedback.textContent = `Caso resolvido! ${chosen.name} estava no mesmo ambiente que ${victim.name}. Tempo: ${formatTime(elapsedSec)}, dicas: ${hintsUsed}. Planta concluída com perfeição.`;
    el.accuseFeedback.className = "accuse-feedback is-ok";
    el.accuseActions.hidden = false;
    setStatus(`Resolvido: ${chosen.name} era o(a) assassino(a).`, "ok");
  } else {
    el.accuseFeedback.textContent = `${chosen.name} não dividiu o ambiente com a vítima. Revise as pistas e tente de novo.`;
    el.accuseFeedback.className = "accuse-feedback is-error";
  }
}

function resolveLastPuzzle() {
  const id = store.lastCaseId;
  if (!id) return CAMPAIGN_CASES[0];
  const camp = CAMPAIGN_CASES.find((c) => c.id === id);
  if (camp) return camp;
  if (id === `daily-${getDailyDateKey()}`) return getDailyPuzzle();
  if (store.generatedPuzzles && store.generatedPuzzles[id]) return store.generatedPuzzles[id];
  return CAMPAIGN_CASES[0];
}

function wireEvents() {
  document.querySelectorAll("[data-mode]").forEach((btn) => {
    btn.addEventListener("click", () => setMode(btn.dataset.mode));
  });

  document.getElementById("btn-prev-char").addEventListener("click", () => cycleActiveChar(-1));
  document.getElementById("btn-next-char").addEventListener("click", () => cycleActiveChar(1));

  el.autoX.addEventListener("change", () => {
    store.autoX = el.autoX.checked;
    saveStore(store);
  });

  el.undo.addEventListener("click", () => {
    if (history.length === 0) return;
    restoreSnapshot(history.pop());
    setStatus("Última ação desfeita.");
    renderAll();
    persistBoard();
  });

  el.hint.addEventListener("click", () => {
    const hint = getSmartHint(currentPuzzle, placements, currentSolution);
    hintsUsed += 1;
    hintCellKeys.clear();
    if (hint.charId) {
      activeCharId = hint.charId;
      if (hint.type === "correction" && placements[hint.charId]) {
        const wrong = placements[hint.charId];
        hintCellKeys.add(`${wrong.r},${wrong.c}`);
      }
    }
    setStatus(hint.text, hint.type === "correction" ? "error" : "info");
    renderAll();
    persistBoard();
  });

  el.reset.addEventListener("click", () => {
    if (Object.keys(placements).length === 0 && crosses.size === 0 && notes.size === 0) {
      return;
    }
    pushHistory();
    placements = {};
    crosses = new Set();
    notes = new Map();
    hintCellKeys.clear();
    solvedThisSession = false;
    setStatus("Tabuleiro limpo. Você pode usar Desfazer se mudou de ideia.");
    renderAll();
    persistBoard();
  });

  el.accuse.addEventListener("click", openAccuseDialog);
  document.getElementById("btn-go-cover").addEventListener("click", showCover);
  document.getElementById("btn-open-cases").addEventListener("click", () => openCasesDialog("tab-campaign"));
  document.getElementById("btn-open-rules").addEventListener("click", () => el.rulesDialog.showModal());

  // Cover actions
  el.coverPlayBtn.addEventListener("click", () => loadPuzzle(resolveLastPuzzle()));
  document.getElementById("btn-cover-cases").addEventListener("click", () => openCasesDialog("tab-campaign"));
  document.getElementById("btn-cover-daily").addEventListener("click", () => loadPuzzle(getDailyPuzzle()));
  document.getElementById("btn-cover-gen").addEventListener("click", () => openCasesDialog("tab-generator"));
  document.getElementById("btn-cover-rules").addEventListener("click", () => el.rulesDialog.showModal());

  document.querySelectorAll("[data-close-dialog]").forEach((btn) => {
    btn.addEventListener("click", () => btn.closest("dialog")?.close());
  });

  [el.casesDialog, el.rulesDialog, el.accuseDialog].forEach((dlg) => {
    dlg.addEventListener("click", (e) => {
      if (e.target === dlg) dlg.close();
    });
  });

  document.querySelectorAll(".dialog-tab").forEach((tab) => {
    tab.addEventListener("click", () => selectDialogTab(tab.id));
  });

  document.getElementById("btn-play-daily").addEventListener("click", () => {
    const daily = getDailyPuzzle();
    loadPuzzle(daily);
    el.casesDialog.close();
  });

  document.getElementById("btn-generate-case").addEventListener("click", () => {
    const selected = document.querySelector('input[name="gen-size"]:checked');
    const size = Number(selected?.value || 6);
    const puzzle = generatePuzzle({ size, seed: Date.now() });
    loadPuzzle(puzzle);
    el.casesDialog.close();
  });

  el.nextCaseBtn.addEventListener("click", () => {
    el.accuseDialog.close();
    const idx = CAMPAIGN_CASES.findIndex((c) => c.id === currentPuzzle.id);
    if (idx >= 0 && idx < CAMPAIGN_CASES.length - 1) {
      loadPuzzle(CAMPAIGN_CASES[idx + 1]);
    } else {
      const nextGen = generatePuzzle({ size: 6, seed: Date.now() });
      loadPuzzle(nextGen);
    }
  });

  // Android hardware back button support via Capacitor
  const capApp = window.Capacitor?.Plugins?.App;
  if (capApp?.addListener) {
    capApp.addListener("backButton", ({ canGoBack }) => {
      if (el.accuseDialog.open) el.accuseDialog.close();
      else if (el.casesDialog.open) el.casesDialog.close();
      else if (el.rulesDialog.open) el.rulesDialog.close();
      else if (currentView === "game") showCover();
      else if (!canGoBack) capApp.exitApp?.();
    });
  }
}

// Init
renderLegend();
wireEvents();
loadPuzzle(resolveLastPuzzle(), { openView: false });
showCover();
