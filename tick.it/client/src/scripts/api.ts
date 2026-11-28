import type { Board, Item } from './item.ts';

// Ohne VITE_BACKEND_URL wird das Backend auf demselben Host wie das Frontend erwartet (Port 3001).
// So funktioniert der Netzwerkbetrieb, ohne die eigene IPv4 eintragen zu müssen.
const backendHost =
  window.location.hostname && window.location.hostname !== 'localhost'
    ? window.location.hostname
    : '127.0.0.1';
const DEFAULT_URL =
  import.meta.env.VITE_BACKEND_URL || `http://${backendHost}:3001`;

// CREATE: Neues Item an den Server senden
export async function fetchPost(item: Omit<Item, 'id'>): Promise<Item> {
  try {
    const response = await fetch(`${DEFAULT_URL}/api/items`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(item),
    });
    if (!response.ok) {
      throw new Error(`Error saving: HTTP ${response.status}`);
    }
    const createdItem: Item = await response.json();
    window.dispatchEvent(new CustomEvent('itemAdded'));
    return createdItem;
  } catch (error) {
    console.error('Error sending request:', error);
    throw error;
  }
}

// READ: Items eines Boards vom Server abrufen
export async function fetchGet(boardId: number) {
  try {
    const response = await fetch(
      `${DEFAULT_URL}/api/items?boardId=${encodeURIComponent(boardId)}`,
    );
    if (!response.ok) {
      throw new Error(`HTTP error! Status: ${response.status}`);
    }
    return (await response.json()) as Item[];
  } catch (error) {
    console.error('Error retrieving data:', error);
    return null;
  }
}

// UPDATE: Vorhandenes Item teilweise aktualisieren
export async function fetchPatch(
  id: string,
  updates: Partial<Item>,
): Promise<void> {
  try {
    const response = await fetch(`${DEFAULT_URL}/api/items/${id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(updates),
    });
    if (!response.ok) {
      console.error(`Error while patching: HTTP ${response.status}`);
    }
  } catch (error) {
    console.error('Error while patching:', error);
  }
}

// DELETE: Item anhand der ID löschen
export async function fetchDelete(id: string | number): Promise<void> {
  const numericId = typeof id === 'string' ? Number(id) : id;
  if (isNaN(numericId)) {
    console.error('Invalid ID for deletion', id);
    return;
  }
  try {
    const response = await fetch(`${DEFAULT_URL}/api/items/${numericId}`, {
      method: 'DELETE',
    });
    if (!response.ok) {
      console.error(`Error while deleting: HTTP ${response.status}`);
    }
  } catch (error) {
    console.error('Error while deleting:', error);
  }
}

// ===== Boards =====

// READ: Alle Boards abrufen (null, wenn der Server nicht erreichbar ist)
export async function fetchBoards(): Promise<Board[] | null> {
  try {
    const response = await fetch(`${DEFAULT_URL}/api/boards`);
    if (!response.ok) {
      throw new Error(`HTTP error! Status: ${response.status}`);
    }
    return (await response.json()) as Board[];
  } catch (error) {
    console.error('Error retrieving boards:', error);
    return null;
  }
}

// CREATE: Neues Board anlegen
export async function fetchCreateBoard(name: string): Promise<Board> {
  const response = await fetch(`${DEFAULT_URL}/api/boards`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name }),
  });
  if (!response.ok) {
    throw new Error(`Error creating board: HTTP ${response.status}`);
  }
  return (await response.json()) as Board;
}

// UPDATE: Board umbenennen
export async function fetchRenameBoard(
  id: number,
  name: string,
): Promise<Board> {
  const response = await fetch(`${DEFAULT_URL}/api/boards/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name }),
  });
  if (!response.ok) {
    throw new Error(`Error renaming board: HTTP ${response.status}`);
  }
  return (await response.json()) as Board;
}

// DELETE: Board inklusive aller Karten löschen
export async function fetchDeleteBoard(id: number): Promise<void> {
  const response = await fetch(`${DEFAULT_URL}/api/boards/${id}`, {
    method: 'DELETE',
  });
  if (!response.ok) {
    throw new Error(`Error deleting board: HTTP ${response.status}`);
  }
}
