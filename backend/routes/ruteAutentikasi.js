import express from 'express';
import {
  forgotPassword,
  login,
  me,
  register,
  resetPassword,
} from '../controllers/kontrolerAutentikasi.js';
import { authenticateToken } from '../middleware/autentikasi.js';

const router = express.Router();

router.post('/register', register);
router.post('/login', login);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPassword);
router.get('/me', authenticateToken, me);

export default router;
