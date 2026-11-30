import express from 'express';
import {
  createTransaction,
  deleteTransaction,
  listTransactions,
  updateTransaction,
} from '../controllers/transactionController.js';
import { authenticateToken, requireRole } from '../middleware/auth.js';
import { uploadReceipt } from '../middleware/upload.js';

const router = express.Router();

router.use(authenticateToken);
router.get('/', listTransactions);
router.post('/', uploadReceipt.single('receipt'), createTransaction);
router.put('/:id', requireRole('owner'), uploadReceipt.single('receipt'), updateTransaction);
router.delete('/:id', requireRole('owner'), deleteTransaction);

export default router;
