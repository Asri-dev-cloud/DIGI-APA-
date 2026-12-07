import express from 'express';
import {
  createCategory,
  deleteCategory,
  listCategories,
  updateCategory,
} from '../controllers/kontrolerKategori.js';
import { authenticateToken, requireRole } from '../middleware/autentikasi.js';

const router = express.Router();

router.use(authenticateToken);
router.get('/', listCategories);
router.post('/', requireRole('owner'), createCategory);
router.put('/:id', requireRole('owner'), updateCategory);
router.delete('/:id', requireRole('owner'), deleteCategory);

export default router;
