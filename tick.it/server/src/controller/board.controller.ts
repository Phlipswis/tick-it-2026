// ===== Imports =====
import type { Request, Response } from 'express';
import { JsonService } from '../services/jsonServer.service.ts';

const MAX_NAME_LENGTH = 60;
const NAME_ERROR = `Board name must be 1-${MAX_NAME_LENGTH} characters long`;

// Boardnamen aus dem Request lesen: getrimmt, 1-60 Zeichen, sonst null
function parseBoardName(body: unknown): string | null {
  const raw = (body as { name?: unknown } | undefined)?.name;
  const name = typeof raw === 'string' ? raw.trim() : '';
  return name && name.length <= MAX_NAME_LENGTH ? name : null;
}

/**
 * Controller für Board-Requests
 */
export class BoardController {
  // ===== GET: Alle Boards =====
  public async getBoards(_request: Request, response: Response) {
    try {
      const boards = await JsonService.getAllBoards();
      response.status(200).json(boards);
    } catch (error) {
      console.error('GET Boards Error:', error);
      response.status(500).json({ message: 'Internal server error' });
    }
  }

  // ===== POST: Neues Board erstellen =====
  public async createBoard(request: Request, response: Response) {
    try {
      const name = parseBoardName(request.body);
      if (!name) {
        response.status(400).json({ message: NAME_ERROR });
        return;
      }
      const board = await JsonService.createBoard(name);
      response.status(201).json(board);
    } catch (error) {
      console.error('POST Board Error:', error);
      response
        .status(500)
        .json({ message: 'Internal server error', error: String(error) });
    }
  }

  // ===== PATCH: Board umbenennen =====
  public async renameBoard(request: Request, response: Response) {
    try {
      const { id } = request.params;
      const name = parseBoardName(request.body);
      if (!name) {
        response.status(400).json({ message: NAME_ERROR });
        return;
      }

      const boards = await JsonService.getAllBoards();
      if (!boards.some((board) => String(board.id) === id)) {
        response.status(404).json({ message: 'Board not found' });
        return;
      }

      // Nur den Namen übernehmen, andere Felder aus dem Body ignorieren
      const board = await JsonService.renameBoard(id, name);
      response.status(200).json(board);
    } catch (error) {
      console.error('PATCH Board Error:', error);
      response
        .status(500)
        .json({ message: 'Internal server error', error: String(error) });
    }
  }

  // ===== DELETE: Board inklusive Karten löschen =====
  public async deleteBoard(request: Request, response: Response) {
    try {
      const { id } = request.params;
      const boards = await JsonService.getAllBoards();

      if (!boards.some((board) => String(board.id) === id)) {
        response.status(404).json({ message: 'Board not found' });
        return;
      }
      // Es muss immer mindestens ein Board geben
      if (boards.length <= 1) {
        response
          .status(409)
          .json({ message: 'The last remaining board cannot be deleted' });
        return;
      }

      await JsonService.deleteBoard(id);
      response.status(200).json({ message: 'Board deleted successfully' });
    } catch (error) {
      console.error('DELETE Board Error:', error);
      response
        .status(500)
        .json({ message: 'Internal server error', error: String(error) });
    }
  }
}
