// ===== Imports =====
import type { Request, Response } from 'express';
import { JsonService } from '../services/jsonServer.service.ts';

const MAX_NAME_LENGTH = 60;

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
      const name =
        typeof request.body?.name === 'string' ? request.body.name.trim() : '';
      if (!name || name.length > MAX_NAME_LENGTH) {
        response.status(400).json({
          message: `Board name must be 1-${MAX_NAME_LENGTH} characters long`,
        });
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
