import express from 'express';
import { getStoreProfile, seedDemoData, updateStoreProfile } from '../controllers/storeController.js';
import { authenticateToken, requireRole } from '../middleware/auth.js';
import { uploadLogo } from '../middleware/upload.js';

const router = express.Router();

router.use(authenticateToken);
router.get('/', getStoreProfile);
router.put('/', requireRole('owner'), uploadLogo.single('logo'), updateStoreProfile);
router.post('/seed-demo', seedDemoData);

export default router;
