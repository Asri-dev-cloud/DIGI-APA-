import express from 'express';
import {
  createTransaction,
  deleteTransaction,
  listTransactions,
  updateTransaction,
} from '../controllers/kontrolerTransaksi.js';
import { authenticateToken, requireRole } from '../middleware/autentikasi.js';
import { uploadReceipt } from '../middleware/unggah.js';

const router = express.Router();

router.use(authenticateToken);
router.get('/', listTransactions);
router.post('/', uploadReceipt.single('receipt'), createTransaction);
router.put('/:id', requireRole('owner'), uploadReceipt.single('receipt'), updateTransaction);
router.delete('/:id', requireRole('owner'), deleteTransaction);

export default router;
