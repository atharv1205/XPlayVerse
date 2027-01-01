import express from 'express';
import { GETROOM, POSTROOM } from '../controller/roomController.js';
import authMiddleware from '../middleware/authMiddleware.js';
import { roomLimiter } from '../middleware/rateLimiters.js';

const roomRouter = express.Router();

roomRouter.get('/', authMiddleware, GETROOM);
roomRouter.post('/', authMiddleware, roomLimiter, POSTROOM);

export default roomRouter;
