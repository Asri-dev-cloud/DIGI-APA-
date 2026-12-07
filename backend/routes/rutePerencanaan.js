import express from 'express';
import {
  createRecurringBill,
  deleteRecurringBill,
  listBudgets,
  listRecurringBills,
  toggleRecurringBill,
  upsertBudget,
} from '../controllers/kontrolerPerencanaan.js';
import { authenticateToken, requireRole } from '../middleware/autentikasi.js';

const router = express.Router();

router.use(authenticateToken);
router.get('/budgets', listBudgets);
router.post('/budgets', requireRole('owner'), upsertBudget);

router.get('/bills', listRecurringBills);
router.post('/bills', requireRole('owner'), createRecurringBill);
router.patch('/bills/:id', requireRole('owner'), toggleRecurringBill);
router.delete('/bills/:id', requireRole('owner'), deleteRecurringBill);

export default router;
