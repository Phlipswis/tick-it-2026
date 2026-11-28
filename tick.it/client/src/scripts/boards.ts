// ===== Imports =====
import type { Board } from './item';
import {
  fetchBoards,
  fetchCreateBoard,
  fetchDeleteBoard,
  fetchRenameBoard,
} from './api';
import { loadCards } from './board';

// ===== Konstanten =====
// Zuletzt gewähltes Board pro Gerät merken (die Boards selbst liegen im Backend)
const BOARD_KEY = 'tick-it-board';

// ===== DOM-Elemente =====
const boardNameHeading = document.getElementById('board-name');
const changeBoardBtn = document.getElementById('change-board');
const boardModal = document.getElementById('board-modal');
const boardList = document.getElementById('board-list');
const boardForm = document.getElementById('board-form') as HTMLFormElement;
const boardNameInput = document.getElementById(
  'board-name-input',
) as HTMLInputElement;
const deleteBoardBtn = document.getElementById(
  'delete-board-btn',
) as HTMLButtonElement;
const closeBoardBtn = document.getElementById('close-board-btn');
const renameBoardForm = document.getElementById(
  'rename-board-form',
) as HTMLFormElement;
const renameBoardInput = document.getElementById(
  'rename-board-input',
) as HTMLInputElement;

// ===== State =====
let boards: Board[] = [];
let currentBoardId: number | null = null;

export function getCurrentBoardId(): number | null {
  return currentBoardId;
}

function getCurrentBoard(): Board | undefined {
  return boards.find((board) => board.id === currentBoardId);
}

// ===== localStorage (kann z. B. im privaten Modus fehlschlagen) =====
function loadStoredBoardId(): number | null {
  try {
    const value = localStorage.getItem(BOARD_KEY);
    return value === null ? null : Number(value);
  } catch {
    return null;
  }
}

function storeBoardId(id: number) {
  try {
    localStorage.setItem(BOARD_KEY, String(id));
  } catch {
    // Auswahl wird dann nur nicht gemerkt
  }
}

// ===== Anzeige =====
function updateHeader() {
  const name = getCurrentBoard()?.name ?? '';
  if (boardNameHeading) boardNameHeading.textContent = name;
  document.title = name ? `tick.it - ${name}` : 'tick.it - Board';
}

function renderBoardList() {
  if (!boardList) return;
  boardList.replaceChildren();

  for (const board of boards) {
    const isCurrent = board.id === currentBoardId;
    const option = document.createElement('button');
    option.type = 'button';
    option.className = isCurrent ? 'board-option active' : 'board-option';
    option.setAttribute('role', 'listitem');
    if (isCurrent) option.setAttribute('aria-current', 'true');

    const name = document.createElement('span');
    name.className = 'board-option-name';
    name.textContent = board.name;
    option.appendChild(name);

    if (isCurrent) {
      const badge = document.createElement('span');
      badge.className = 'board-option-current';
      badge.textContent = 'Current';
      option.appendChild(badge);
    }

    option.addEventListener('click', async () => {
      closeBoardModal();
      if (!isCurrent) await switchBoard(board.id);
    });
    boardList.appendChild(option);
  }

  // Umbenennen-Feld mit dem aktuellen Namen vorbelegen
  if (renameBoardInput) renameBoardInput.value = getCurrentBoard()?.name ?? '';

  // Das letzte Board kann nicht gelöscht werden
  if (deleteBoardBtn) {
    const isLast = boards.length <= 1;
    deleteBoardBtn.disabled = isLast;
    deleteBoardBtn.title = isLast ? 'The last board cannot be deleted' : '';
  }
}

// ===== Board wechseln =====
async function switchBoard(id: number) {
  currentBoardId = id;
  storeBoardId(id);
  updateHeader();
  renderBoardList();
  await loadCards(id);
}

// ===== Modal öffnen/schließen =====
function openBoardModal() {
  renderBoardList();
  boardModal?.classList.add('active');
}

function closeBoardModal() {
  boardModal?.classList.remove('active');
  boardForm?.reset();
}

// ===== Event-Listener =====
function initBoardModalListeners() {
  changeBoardBtn?.addEventListener('click', openBoardModal);
  closeBoardBtn?.addEventListener('click', closeBoardModal);

  boardModal?.addEventListener('click', (e) => {
    if (e.target === boardModal) closeBoardModal();
  });

  // Neues Board anlegen und direkt dorthin wechseln
  boardForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = boardNameInput?.value.trim() ?? '';
    if (!name) return;

    try {
      const board = await fetchCreateBoard(name);
      boards.push(board);
      closeBoardModal();
      await switchBoard(board.id);
    } catch (error) {
      console.error('Error occured while creating board:', error);
      alert('Error occured while creating board, please try again.');
    }
  });

  // Aktuelles Board umbenennen
  renameBoardForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const board = getCurrentBoard();
    const name = renameBoardInput?.value.trim() ?? '';
    if (!board || !name) return;

    // Unveränderter Name: nichts senden
    if (name === board.name) {
      closeBoardModal();
      return;
    }

    try {
      const updated = await fetchRenameBoard(board.id, name);
      board.name = updated.name;
      updateHeader();
      renderBoardList();
      closeBoardModal();
    } catch (error) {
      console.error('Error occured while renaming board:', error);
      alert('Error occured while renaming board, please try again.');
    }
  });

  // Aktuelles Board inklusive aller Karten löschen
  deleteBoardBtn?.addEventListener('click', async () => {
    const board = getCurrentBoard();
    if (!board || boards.length <= 1) return;

    const confirmed = confirm(
      `Delete board "${board.name}" and all of its cards?`,
    );
    if (!confirmed) return;

    try {
      await fetchDeleteBoard(board.id);
      boards = boards.filter((b) => b.id !== board.id);
      closeBoardModal();
      await switchBoard(boards[0].id);
    } catch (error) {
      console.error('Error occured while deleting board:', error);
      alert('Error occured while deleting board, please try again.');
    }
  });
}

// ===== Initialisierung (wird von board.ts aufgerufen) =====
export async function initBoards() {
  initBoardModalListeners();

  const loaded = await fetchBoards();
  if (!loaded || loaded.length === 0) {
    alert('Error reaching server!');
    return;
  }
  boards = loaded;

  // Zuletzt gewähltes Board, falls es noch existiert, sonst das erste
  const storedId = loadStoredBoardId();
  const initial = boards.find((board) => board.id === storedId) ?? boards[0];
  await switchBoard(initial.id);
}
