import express from 'express';
import { authenticateToken } from '../middleware/autentikasi.js';
import {
  createPersonalTransaction,
  deletePersonalTransaction,
  listPersonalTransactions,
  updatePersonalTransaction,
} from '../controllers/kontrolerPribadi.js';

const router = express.Router();

router.use(authenticateToken);

router.get('/', listPersonalTransactions);
router.post('/', createPersonalTransaction);
router.put('/:id', updatePersonalTransaction);
router.delete('/:id', deletePersonalTransaction);

export default router;
