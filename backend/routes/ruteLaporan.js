import express from 'express';
import {
  exportReportExcel,
  exportReportPdf,
  getAgingReport,
  getCashFlowReport,
  getCategoryLedger,
  getDashboardAnalytics,
  getProfitLoss,
} from '../controllers/kontrolerLaporan.js';
import { authenticateToken } from '../middleware/autentikasi.js';

const router = express.Router();

router.use(authenticateToken);
router.get('/dashboard-analytics', getDashboardAnalytics);
router.get('/profit-loss', getProfitLoss);
router.get('/cash-flow', getCashFlowReport);
router.get('/ledger', getCategoryLedger);
router.get('/aging', getAgingReport);
router.get('/export/pdf', exportReportPdf);
router.get('/export/excel', exportReportExcel);

export default router;
