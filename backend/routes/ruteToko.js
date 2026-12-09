import express from 'express';
import { getStoreProfile, seedDemoData, updateStoreProfile } from '../controllers/kontrolerToko.js';
import { authenticateToken, requireRole } from '../middleware/autentikasi.js';
import { uploadLogo } from '../middleware/unggah.js';

const router = express.Router();

router.use(authenticateToken);
router.get('/', getStoreProfile);
router.put('/', requireRole('owner'), uploadLogo.single('logo'), updateStoreProfile);
router.post('/seed-demo', requireRole('owner'), seedDemoData);

export default router;
