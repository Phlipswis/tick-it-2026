// ===== Imports =====
import { fetchGet, fetchPatch, fetchDelete } from './api';
import type { Item, Lane, Prioritaet } from './item';
import { openEditModal, initModalListeners, setAllItems } from './modal';
import { initBoards } from './boards';

// ===== Priorität =====
const PRIORITAET_LABELS: Record<Prioritaet, string> = {
  hoch: 'High',
  normal: 'Normal',
  niedrig: 'Low',
};

const PRIORITAET_RANG: Record<Prioritaet, number> = {
  hoch: 0,
  normal: 1,
  niedrig: 2,
};

export function isPrioritaet(value: unknown): value is Prioritaet {
  return value === 'hoch' || value === 'normal' || value === 'niedrig';
}

// Sortierung: zuerst Priorität (hoch oben), dann Deadline (nächste oben),
// Karten ohne Deadline ans Ende der jeweiligen Prioritätsgruppe
function compareItems(a: Item, b: Item): number {
  const rangDiff =
    PRIORITAET_RANG[a.prioritaet ?? 'normal'] -
    PRIORITAET_RANG[b.prioritaet ?? 'normal'];
  if (rangDiff !== 0) return rangDiff;

  if (a.date && b.date) return a.date.localeCompare(b.date); // YYYY-MM-DD
  if (a.date) return -1;
  if (b.date) return 1;
  return 0;
}

// ===== DOM-Elemente =====
const trash = document.getElementById('trash');
const lanes = document.querySelectorAll<HTMLElement>('.lane');

// ===== Typprüfung =====
function isLane(value: string): value is Lane {
  return [
    'lane-backlog',
    'lane-in-progress',
    'lane-review',
    'lane-done',
  ].includes(value);
}

// ===== Drag & Drop =====
lanes.forEach((lane) => {
  lane.addEventListener('dragover', (e) => e.preventDefault());
  lane.addEventListener('drop', onDrop);
});

async function onDrop(event: DragEvent) {
  event.preventDefault();
  if (!event.dataTransfer || !(event.currentTarget instanceof HTMLElement))
    return;

  const cardId = event.dataTransfer.getData('text/plain');
  const laneId = event.currentTarget.id;

  if (!isLane(laneId)) return;

  const card = document.getElementById(cardId);
  if (!card) return;

  event.currentTarget.appendChild(card);
  const item = findItem(cardId);
  if (item) item.lane = laneId;
  sortLane(event.currentTarget);
  await fetchPatch(cardId, { lane: laneId });
}

function onDragStart(event: DragEvent) {
  if (!event.dataTransfer || !(event.target instanceof HTMLElement)) return;
  event.dataTransfer.setData('text/plain', event.target.id);
}

// ===== Karten erzeugen & laden =====
let allItems: Item[] = [];

// ===== Deadline-Status =====
// Datum als YYYY-MM-DD in lokaler Zeit (toISOString() wäre UTC und kann einen Tag abweichen)
function toLocalDateString(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

type DeadlineStatus = 'overdue' | 'soon' | null;

// overdue: Deadline liegt in der Vergangenheit
// soon:    Deadline ist heute oder morgen (einen Tag vor Ablauf)
function getDeadlineStatus(date: string): DeadlineStatus {
  const now = new Date();
  const today = toLocalDateString(now);
  const tomorrow = toLocalDateString(
    new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1),
  );
  if (date < today) return 'overdue';
  if (date <= tomorrow) return 'soon';
  return null;
}

const DEADLINE_STATUS_LABELS: Record<'overdue' | 'soon', string> = {
  overdue: 'overdue',
  soon: 'due soon',
};

// Farbklasse und Screenreader-Hinweis einer Deadline setzen
function applyDeadlineStatus(deadline: HTMLElement) {
  const date = deadline.dataset.date;
  if (!date) return;
  const status = getDeadlineStatus(date);

  deadline.classList.toggle('card-deadline-overdue', status === 'overdue');
  deadline.classList.toggle('card-deadline-soon', status === 'soon');

  const label = status
    ? `Deadline ${date} (${DEADLINE_STATUS_LABELS[status]})`
    : `Deadline ${date}`;
  deadline.setAttribute('aria-label', label);
  deadline.title = label;
}

// Bei geöffneter Seite regelmäßig prüfen, damit der Wechsel um Mitternacht greift
setInterval(() => {
  document
    .querySelectorAll<HTMLElement>('.card-deadline')
    .forEach(applyDeadlineStatus);
}, 60_000);

// json-server vergibt numerische IDs, DOM-IDs sind Strings -> per String vergleichen
function findItem(id: string): Item | undefined {
  return allItems.find((item) => String(item.id) === id);
}

// Karten einer Spalte im DOM nach compareItems() neu anordnen
function sortLane(lane: HTMLElement) {
  const cards = Array.from(lane.querySelectorAll<HTMLElement>('.card'));
  cards
    .map((card) => ({ card, item: findItem(card.id) }))
    .sort((a, b) => (a.item && b.item ? compareItems(a.item, b.item) : 0))
    .forEach(({ card }) => lane.appendChild(card));
}

// Spalte neu sortieren, in der eine bestimmte Karte liegt
export function sortLaneOfCard(cardId: string) {
  const lane = document.getElementById(cardId)?.closest<HTMLElement>('.lane');
  if (lane) sortLane(lane);
}

// Inhalt einer Karte (neu) aufbauen – genutzt beim Erstellen und Bearbeiten
export function renderCardContent(card: HTMLElement, item: Item) {
  card.replaceChildren();

  // Kopfzeile: Titel links, Priorität rechts
  const prioritaet = item.prioritaet ?? 'normal';
  const header = document.createElement('div');
  header.className = 'card-header';

  const title = document.createElement('div');
  title.className = 'card-title';
  title.textContent = item.titel;
  header.appendChild(title);

  const priority = document.createElement('span');
  priority.className = `card-priority card-priority-${prioritaet}`;
  priority.textContent = PRIORITAET_LABELS[prioritaet];
  priority.setAttribute(
    'aria-label',
    `Priority: ${PRIORITAET_LABELS[prioritaet]}`,
  );
  header.appendChild(priority);

  card.appendChild(header);

  // Beschreibung (optional)
  if (item.beschreibung) {
    const desc = document.createElement('div');
    desc.className = 'card-description';
    desc.textContent = item.beschreibung;
    card.appendChild(desc);
  }

  // Footer: Deadline links, zuständige Personen rechts (beides optional)
  const personen = item.personen ?? [];
  if (item.date || personen.length > 0) {
    const footer = document.createElement('div');
    footer.className = 'card-footer';

    if (item.date) {
      const deadline = document.createElement('div');
      deadline.className = 'card-deadline';
      deadline.textContent = item.date;
      deadline.dataset.date = item.date;
      applyDeadlineStatus(deadline);
      footer.appendChild(deadline);
    }

    if (personen.length > 0) {
      const persons = document.createElement('div');
      persons.className = 'card-persons';
      persons.setAttribute('aria-label', 'Responsible persons');
      for (const kuerzel of personen) {
        const badge = document.createElement('span');
        badge.className = 'card-person';
        badge.textContent = kuerzel;
        persons.appendChild(badge);
      }
      footer.appendChild(persons);
    }

    card.appendChild(footer);
  }
}

export function createCard(item: Item) {
  const card = document.createElement('div');
  card.id = item.id;
  card.className = 'card';
  card.draggable = true;

  renderCardContent(card, item);

  card.addEventListener('dragstart', onDragStart);
  card.addEventListener('click', () => openEditModal(item));

  document.getElementById(item.lane)?.appendChild(card);
}

// Karten eines Boards laden (ersetzt alle aktuell angezeigten Karten)
export async function loadCards(boardId: number) {
  document.querySelectorAll('.lane .card').forEach((card) => card.remove());
  allItems = [];
  setAllItems(allItems);

  const items = await fetchGet(boardId);
  if (!items) {
    alert('Error reaching server!');
    return;
  }

  allItems = items;
  setAllItems(allItems); // Overlay synchronisieren

  for (const item of items) {
    createCard(item);
  }
  lanes.forEach(sortLane);
}

// ===== Karten löschen =====
trash?.addEventListener('drop', async (event: DragEvent) => {
  event.preventDefault();
  if (!event.dataTransfer) return;

  const cardId = event.dataTransfer.getData('text/plain');
  document.getElementById(cardId)?.remove();
  await fetchDelete(cardId);

  allItems = allItems.filter((item) => String(item.id) !== cardId);
  setAllItems(allItems);
});

trash?.addEventListener('dragover', (e) => e.preventDefault());

// ===== Initialisierung =====
// Listener einmalig registrieren, damit das Modal auch ohne Backend bedienbar bleibt
initModalListeners(allItems);
// Boards laden, aktuelles Board wählen und dessen Karten anzeigen
initBoards();
