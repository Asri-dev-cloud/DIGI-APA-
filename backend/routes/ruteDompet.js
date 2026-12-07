import express from 'express';
import {
  createWallet,
  deleteWallet,
  getWalletMutations,
  listWallets,
  transferBetweenWallets,
  updateWallet,
} from '../controllers/kontrolerDompet.js';
import { authenticateToken, requireRole } from '../middleware/autentikasi.js';

const router = express.Router();

router.use(authenticateToken);
router.get('/', listWallets);
router.get('/:id/mutations', getWalletMutations);
router.post('/', requireRole('owner'), createWallet);
router.put('/:id', requireRole('owner'), updateWallet);
router.delete('/:id', requireRole('owner'), deleteWallet);
router.post('/transfer', requireRole('owner'), transferBetweenWallets);

export default router;
