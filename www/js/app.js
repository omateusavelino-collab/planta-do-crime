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
} from "./engine.js";
import { objectIcon, conceptDiagram } from "./icons.js";
import { loadStore, saveStore, saveGeneratedPuzzle, markCaseSolved } from "./storage.js";

const store = loadStore();

let currentView = "cover"; // "cover" | "game"
let currentPuzzle = null;
let currentKillerId = null;

let placements = {}; // charId -> { r, c }
let manualCrosses = new Set(); // "r,c"
let notes = new Map(); // "r,c" -> Set(charId)
let noteMode = false;
let activeCharId = null;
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
  noteModeBtn: document.getElementById("btn-note-mode"),
  status: document.getElementById("status-line"),
  dossierCol: document.getElementById("dossier-col"),
  toggleDossier: document.getElementById("btn-toggle-dossier"),
  suspects: document.getElementById("suspect-list"),
  activeLabel: document.getElementById("active-char-label"),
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

function computeAutoCrosses() {
  const auto = new Set();
  const n = currentPuzzle.size;
  const occupied = new Set(
    Object.values(placements)
      .filter(Boolean)
      .map((p) => `${p.r},${p.c}`)
  );

  for (const pos of Object.values(placements)) {
    if (!pos) continue;
    for (let i = 0; i < n; i++) {
      const kRow = `${pos.r},${i}`;
      if (!occupied.has(kRow) && isOccupiable(currentPuzzle, pos.r, i)) {
        auto.add(kRow);
      }
      const kCol = `${i},${pos.c}`;
      if (!occupied.has(kCol) && isOccupiable(currentPuzzle, i, pos.c)) {
        auto.add(kCol);
      }
    }
  }
  return auto;
}

function persistBoard() {
  if (!currentPuzzle) return;
  const notesObj = {};
  for (const [k, s] of notes.entries()) {
    if (s.size > 0) notesObj[k] = [...s];
  }
  store.boards[currentPuzzle.id] = {
    placements: JSON.parse(JSON.stringify(placements)),
    crosses: [...manualCrosses],
    notes: notesObj,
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
  const anchors = new Map();
  for (const rm of puzzle.rooms) {
    let bestRow = -1;
    let bestCol = -1;
    let bestSpan = 0;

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
  currentKillerId = solved.killerId;

  const saved = store.boards[puzzle.id];
  if (saved) {
    placements = saved.placements || {};
    manualCrosses = new Set(saved.crosses || []);
    notes = new Map();
    for (const [k, arr] of Object.entries(saved.notes || {})) {
      notes.set(k, new Set(arr));
    }
    elapsedSec = saved.elapsedSec || 0;
    hintsUsed = saved.hintsUsed || 0;
  } else {
    placements = {};
    manualCrosses = new Set();
    notes = new Map();
    elapsedSec = 0;
    hintsUsed = 0;
  }
  noteMode = false;
  syncNoteButton();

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
      ? "Caso já resolvido. Toque em uma pessoa para remover ou revise a planta."
      : activeChar
        ? `Toque em uma casa livre para posicionar ${activeChar.name}.`
        : "Selecione um suspeito e toque em uma casa livre."
  );

  renderAll();
  startTimer();
  persistBoard();
  if (openView) showGame();
}

function toggleManualCross(r, c) {
  const key = `${r},${c}`;
  if (!isOccupiable(currentPuzzle, r, c)) return;
  const occupantId = Object.keys(placements).find(
    (id) => placements[id] && placements[id].r === r && placements[id].c === c
  );
  if (occupantId) return;

  if (manualCrosses.has(key)) {
    manualCrosses.delete(key);
    setStatus("Marcação X removida.");
  } else {
    manualCrosses.add(key);
    setStatus("Casa marcada com X.");
  }
  renderAll();
  persistBoard();
}

function onCellClick(r, c) {
  const key = `${r},${c}`;

  if (!isOccupiable(currentPuzzle, r, c)) {
    const obj = getObjectAt(currentPuzzle, r, c);
    const label = OBJECT_META[obj.type]?.label || "objeto";
    setStatus(`Casa bloqueada por ${OBJECT_META[obj.type]?.article || "um"} ${label}. Ninguém pode ficar aqui.`, "error");
    return;
  }

  // If cell already has a placed person, clicking it removes them and resets their auto-X!
  const occupantId = Object.keys(placements).find(
    (id) => placements[id] && placements[id].r === r && placements[id].c === c
  );

  if (occupantId) {
    const removed = currentPuzzle.characters.find((x) => x.id === occupantId);
    delete placements[occupantId];
    activeCharId = occupantId;
    setStatus(`${removed?.name || "Personagem"} removido(a) do mapa.`);
    renderAll();
    persistBoard();
    return;
  }

  if (!activeCharId) {
    setStatus("Escolha um suspeito nas setas abaixo antes de posicionar.", "error");
    return;
  }

  const ch = currentPuzzle.characters.find((x) => x.id === activeCharId);

  if (noteMode) {
    if (!notes.has(key)) notes.set(key, new Set());
    const cellNotes = notes.get(key);
    if (cellNotes.has(ch.id)) {
      cellNotes.delete(ch.id);
      if (cellNotes.size === 0) notes.delete(key);
      setStatus(`Nota ${ch.initial} removida de L${r + 1} C${c + 1}.`);
    } else {
      cellNotes.add(ch.id);
      manualCrosses.delete(key);
      setStatus(`Nota ${ch.initial} marcada em L${r + 1} C${c + 1}.`);
    }
    renderAll();
    persistBoard();
    return;
  }

  placements[ch.id] = { r, c };
  manualCrosses.delete(key);
  notes.delete(key);
  for (const [nk, set] of notes.entries()) {
    set.delete(ch.id);
    if (set.size === 0) notes.delete(nk);
  }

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

  renderAll();
  persistBoard();
}

function renderBoard() {
  const n = currentPuzzle.size;
  el.grid.style.gridTemplateColumns = `repeat(${n}, minmax(0, 1fr))`;
  el.grid.style.gridTemplateRows = `repeat(${n}, minmax(0, 1fr))`;

  const roomAnchors = getRoomLabelAnchors(currentPuzzle);
  const autoCrosses = computeAutoCrosses();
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
      const hasX = autoCrosses.has(key) || manualCrosses.has(key);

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

      const parts = [`Linha ${r + 1}, coluna ${c + 1}`, roomObj?.name || ""];
      if (obj) parts.push(OBJECT_META[obj.type]?.label || obj.type);
      if (occ) parts.push(`ocupado por ${occ.name}, toque para remover`);
      else if (hasX) parts.push("riscado");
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
        if (hasX) {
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

      // Tap + long-press (for optional manual X)
      let pressTimer = null;
      let longPressed = false;
      btn.addEventListener("pointerdown", (e) => {
        if (e.button === 2) return;
        longPressed = false;
        pressTimer = setTimeout(() => {
          longPressed = true;
          toggleManualCross(r, c);
        }, 420);
      });
      const cancelPress = () => {
        if (pressTimer) {
          clearTimeout(pressTimer);
          pressTimer = null;
        }
      };
      btn.addEventListener("pointerup", cancelPress);
      btn.addEventListener("pointerleave", cancelPress);
      btn.addEventListener("pointercancel", cancelPress);
      btn.addEventListener("contextmenu", (e) => {
        e.preventDefault();
        toggleManualCross(r, c);
      });
      btn.addEventListener("click", () => {
        if (longPressed) {
          longPressed = false;
          return;
        }
        onCellClick(r, c);
      });

      frag.appendChild(btn);
    }
  }

  el.grid.innerHTML = "";
  el.grid.appendChild(frag);
}

function renderActiveClueBar() {
  const active = currentPuzzle.characters.find((x) => x.id === activeCharId) || currentPuzzle.characters[0];
  if (!active) return;
  const pos = placements[active.id];
  const suffix = pos ? ` (L${pos.r + 1} C${pos.c + 1})` : "";
  el.activeClueName.textContent = active.isVictim
    ? `${active.initial}. ${active.name} (Vítima)${suffix}`
    : `${active.initial}. ${active.name}${suffix}`;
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
      renderAll();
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
}

function renderAll() {
  renderBoard();
  renderSuspects();
  renderStats();
}

function cycleActiveChar(delta) {
  const list = currentPuzzle.characters;
  if (!list.length) return;
  const idx = Math.max(0, list.findIndex((c) => c.id === activeCharId));
  const next = list[(idx + delta + list.length) % list.length];
  activeCharId = next.id;
  renderAll();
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
    el.accuseFeedback.textContent = `Caso resolvido! ${chosen.name} estava no mesmo ambiente que ${victim.name}. Tempo: ${formatTime(elapsedSec)}. Planta concluída com perfeição.`;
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

function syncNoteButton() {
  el.noteModeBtn.classList.toggle("is-active", noteMode);
  el.noteModeBtn.setAttribute("aria-pressed", String(noteMode));
}

function wireEvents() {
  el.noteModeBtn.addEventListener("click", () => {
    noteMode = !noteMode;
    syncNoteButton();
    const active = currentPuzzle?.characters.find((x) => x.id === activeCharId);
    setStatus(
      noteMode
        ? `Modo rascunho ativo: toque onde ${active?.name || "o suspeito"} pode estar.`
        : `Modo posicionar ativo: toque para colocar ${active?.name || "o suspeito"}.`
    );
  });

  document.getElementById("btn-prev-char").addEventListener("click", () => cycleActiveChar(-1));
  document.getElementById("btn-next-char").addEventListener("click", () => cycleActiveChar(1));

  el.toggleDossier.addEventListener("click", () => {
    const open = el.dossierCol.classList.toggle("is-open");
    el.toggleDossier.setAttribute("aria-expanded", String(open));
    el.toggleDossier.textContent = open ? "Ocultar todas as pistas" : "Ver todas as pistas";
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
