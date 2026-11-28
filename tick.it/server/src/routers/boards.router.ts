import { Router } from 'express';
import { BoardController } from '../controller/board.controller.ts';

/**
 * Router for handling board-related requests
 */
export const boardRouter = Router();

/**
 * Controller handling board-related requests
 */
export const boardController = new BoardController();

// GET: Alle Boards abrufen
// Route: GET '/api/boards/'
boardRouter.get('/', boardController.getBoards);

// POST: Neues Board erstellen
// Route: POST '/api/boards/'
boardRouter.post('/', boardController.createBoard);

// PATCH: Board umbenennen
// Route: PATCH '/api/boards/:id'
boardRouter.patch('/:id', boardController.renameBoard);

// DELETE: Board inklusive aller Karten löschen
// Route: DELETE '/api/boards/:id'
boardRouter.delete('/:id', boardController.deleteBoard);
