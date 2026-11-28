import type { Item } from './item';
import { fetchPost, fetchPatch, fetchDelete } from './api';
import {
  createCard,
  renderCardContent,
  isPrioritaet,
  sortLaneOfCard,
} from './board';
import { getCurrentBoardId } from './boards';

// ===== Hilfsfunktionen =====
// "PW, mk ,, AB" -> ['PW', 'mk', 'AB']
function parsePersonen(input: string): string[] {
  return input
    .split(',')
    .map((kuerzel) => kuerzel.trim())
    .filter((kuerzel) => kuerzel.length > 0);
}

// ===== DOM-Elemente =====
const modal = document.getElementById('card-modal');
const cancelBtn = document.getElementById('cancel-btn');
const deleteBtn = document.getElementById('delete-btn');
const cardForm = document.getElementById('card-form') as HTMLFormElement;
const modalTitle = document.getElementById('modal-title');
const submitBtn = document.getElementById('submit-btn');
const addcard = document.getElementById('addcard');

// ===== State für Bearbeitungsmodus =====
let editingCardId: string | null = null;
let allItems: Item[] = [];

// ===== Modal öffnen/schließen =====
export function openModal() {
  modal?.classList.add('active');
}

export function closeModalHandler() {
  modal?.classList.remove('active');
  cardForm?.reset();
  editingCardId = null;

  if (modalTitle) modalTitle.textContent = 'Create new card';
  if (submitBtn) submitBtn.textContent = 'Save';
  if (deleteBtn) deleteBtn.style.display = 'none';
}

// ===== Karte bearbeiten im Modal =====
export function openEditModal(item: Item) {
  editingCardId = item.id;

  if (modalTitle) modalTitle.textContent = 'Edit card';
  if (submitBtn) submitBtn.textContent = 'Save';
  if (deleteBtn) deleteBtn.style.display = 'block';

  const titleInput = document.getElementById('card-title') as HTMLInputElement;
  const descInput = document.getElementById(
    'card-description',
  ) as HTMLTextAreaElement;
  const deadlineInput = document.getElementById(
    'card-deadline',
  ) as HTMLInputElement;

  const personsInput = document.getElementById(
    'card-persons',
  ) as HTMLInputElement;
  const priorityInput = document.getElementById(
    'card-priority',
  ) as HTMLSelectElement;

  if (titleInput) titleInput.value = item.titel;
  if (priorityInput) priorityInput.value = item.prioritaet ?? 'normal';
  if (descInput) descInput.value = item.beschreibung || '';
  if (deadlineInput) deadlineInput.value = item.date || '';
  if (personsInput) personsInput.value = (item.personen ?? []).join(', ');

  openModal();
}

// ===== Event-Listener für Modal =====
export function initModalListeners(itemsState: Item[]) {
  allItems = itemsState;

  addcard?.addEventListener('click', () => {
    editingCardId = null;
    openModal();
  });

  cancelBtn?.addEventListener('click', closeModalHandler);

  modal?.addEventListener('click', (e) => {
    if (e.target === modal) closeModalHandler();
  });

  deleteBtn?.addEventListener('click', async () => {
    if (!editingCardId) return;

    try {
      document.getElementById(editingCardId)?.remove();
      await fetchDelete(editingCardId);

      const index = allItems.findIndex((item) => item.id === editingCardId);
      if (index !== -1) allItems.splice(index, 1);

      closeModalHandler();
    } catch (error) {
      console.error('Error occured while deleting card:', error);
      alert('Error occured while deleting card, please try again.');
    }
  });
}

// ===== Getter/Setter =====
export function getEditingCardId() {
  return editingCardId;
}

export function setAllItems(items: Item[]) {
  allItems = items;
}

// ===== DOM aktualisieren bei Bearbeitung =====
function updateCardDisplay(item: Item) {
  const card = document.getElementById(item.id);
  if (!card) return;
  renderCardContent(card, item);
}

// ===== Form Submission =====
cardForm?.addEventListener('submit', async (e) => {
  e.preventDefault();

  const formData = new FormData(cardForm);
  const titel = formData.get('title') as string;
  const beschreibung = formData.get('description') as string;
  const deadline = formData.get('deadline') as string;
  const personen = parsePersonen((formData.get('persons') as string) ?? '');
  const priorityValue = formData.get('priority');
  const prioritaet = isPrioritaet(priorityValue) ? priorityValue : 'normal';

  if (!titel) return;

  try {
    if (!editingCardId) {
      // Neue Karte erstellen – gehört immer zum aktuell gewählten Board
      const boardId = getCurrentBoardId();
      if (boardId === null) {
        alert('Error reaching server!');
        return;
      }
      const newItem: Omit<Item, 'id'> = {
        titel,
        lane: 'lane-backlog',
        boardId,
        beschreibung: beschreibung || undefined,
        date: deadline || undefined,
        personen: personen.length > 0 ? personen : undefined,
        prioritaet,
      };

      const createdItem: Item = await fetchPost(newItem);
      allItems.push(createdItem);
      createCard(createdItem);
      sortLaneOfCard(String(createdItem.id));
    } else {
      // Karte bearbeiten
      await fetchPatch(editingCardId, {
        titel,
        beschreibung,
        // '' statt undefined, damit eine gelöschte Deadline auch gespeichert wird
        date: deadline,
        personen, // leeres Array statt undefined, damit Entfernen gespeichert wird
        prioritaet,
      });
      const item = allItems.find((i) => String(i.id) === String(editingCardId));
      if (item) {
        item.titel = titel;
        item.beschreibung = beschreibung || undefined;
        item.date = deadline || undefined;
        item.personen = personen;
        item.prioritaet = prioritaet;
        updateCardDisplay(item);
        sortLaneOfCard(String(item.id));
      }
    }

    closeModalHandler();
  } catch (error) {
    console.error('Error occured while saving card:', error);
    alert('Error occured while saving card, please try again.');
  }
});
