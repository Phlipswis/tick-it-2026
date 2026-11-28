// ===== Imports =====
import type { Item } from '../models/item.ts';
import type { Board } from '../models/board.ts';
import { hostname, jsonPort } from '../main.ts';

// ===== Re-Exports =====
export * as JsonService from './jsonServer.service.ts';

// ===== GET: Alle Items abrufen =====
/**
 * Uses the Fetch API to get records from a specified URL.
 * @returns A Promise that resolves to an array of Item objects.
 */
export async function getAllItems(): Promise<Item[]> {
  const url = `http://${hostname}:${jsonPort}/items`;
  try {
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'node',
      },
    });
    if (!response.ok) {
      throw new Error(`HTTP error! Status: ${response.status}`);
    }
    return (await response.json()) as Item[];
  } catch (error) {
    console.error('Fehler beim Abrufen der Items:', error);
    return [];
  }
}

// ===== CREATE: Neues Item erstellen =====
/**
 * Uses the Fetch API to post a record to a specified URL.
 * @param jsonPayload - The JSON payload to be sent.
 * @returns A Promise that resolves to a string representing the response content.
 */
export async function createItem(jsonPayload: string): Promise<string> {
  const url = `http://${hostname}:${jsonPort}/items`;
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'User-Agent': 'node',
    },
    body: jsonPayload,
  });
  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(
      `HTTP error! status: ${response.status}, body: ${errorText}`,
    );
  }
  const responseData = await response.json();
  return JSON.stringify(responseData);
}

// ===== UPDATE: Item aktualisieren =====
/**
 * Updates an item by id.
 * @param id - ID des Items
 * @param jsonPayload - The JSON payload with updates
 */
export async function updateItem(
  id: string,
  jsonPayload: string,
): Promise<void> {
  const url = `http://${hostname}:${jsonPort}/items/${id}`;
  const response = await fetch(url, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      'User-Agent': 'node',
    },
    body: jsonPayload,
  });
  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(
      `HTTP error! status: ${response.status}, body: ${errorText}`,
    );
  }
}

// ===== DELETE: Item löschen =====
/**
 * Deletes an item by id.
 * @param id - ID des Items
 */
export async function deleteItem(id: string): Promise<void> {
  const url = `http://${hostname}:${jsonPort}/items/${id}`;
  const response = await fetch(url, {
    method: 'DELETE',
    headers: {
      'User-Agent': 'node',
    },
  });
  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(
      `HTTP error! status: ${response.status}, body: ${errorText}`,
    );
  }
}

// ===== Hilfsfunktion für Requests an json-server =====
/**
 * Sends a request to json-server (with the required User-Agent header).
 * @param path - Path relative to json-server, e.g. '/boards'
 * @param init - Optional fetch options
 * @returns The parsed JSON response
 */
async function jsonServerRequest<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const response = await fetch(`http://${hostname}:${jsonPort}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      'User-Agent': 'node',
      ...init.headers,
    },
  });
  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(
      `HTTP error! status: ${response.status}, body: ${errorText}`,
    );
  }
  return (await response.json()) as T;
}

// ===== GET: Items eines Boards =====
/**
 * Returns all items that belong to the given board.
 * Filtered here (not via json-server query) to avoid number/string mismatches.
 * @param boardId - ID des Boards
 */
export async function getItemsByBoard(boardId: string): Promise<Item[]> {
  const items = await jsonServerRequest<Item[]>('/items');
  return items.filter((item) => String(item.boardId) === boardId);
}

// ===== GET: Alle Boards =====
export async function getAllBoards(): Promise<Board[]> {
  return jsonServerRequest<Board[]>('/boards');
}

// ===== CREATE: Neues Board =====
/**
 * Creates a new board.
 * @param name - Name des Boards
 * @returns The created board including its id
 */
export async function createBoard(name: string): Promise<Board> {
  return jsonServerRequest<Board>('/boards', {
    method: 'POST',
    body: JSON.stringify({ name }),
  });
}

// ===== UPDATE: Board umbenennen =====
/**
 * Renames a board.
 * @param id - ID des Boards
 * @param name - Neuer Name
 * @returns The updated board
 */
export async function renameBoard(id: string, name: string): Promise<Board> {
  return jsonServerRequest<Board>(`/boards/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ name }),
  });
}

// ===== DELETE: Board inklusive aller Karten löschen =====
/**
 * Deletes all items of a board first, then the board itself.
 * @param id - ID des Boards
 */
export async function deleteBoard(id: string): Promise<void> {
  const items = await getItemsByBoard(id);
  for (const item of items) {
    await deleteItem(String(item.id));
  }
  await jsonServerRequest<unknown>(`/boards/${id}`, { method: 'DELETE' });
}
