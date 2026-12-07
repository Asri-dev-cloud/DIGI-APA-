import express from 'express';
import {
  createDebt,
  deleteDebt,
  listDebts,
  payDebt,
} from '../controllers/kontrolerKasbon.js';
import { authenticateToken, requireRole } from '../middleware/autentikasi.js';

const router = express.Router();

router.use(authenticateToken);
router.get('/', listDebts);
router.post('/', createDebt);
router.post('/:id/pay', payDebt);
router.delete('/:id', requireRole('owner'), deleteDebt);

export default router;
