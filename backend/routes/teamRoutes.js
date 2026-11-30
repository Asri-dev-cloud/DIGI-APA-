import express from 'express';
import {
  addTeamMember,
  listAuditLogs,
  listTeamMembers,
  updateTeamMember,
} from '../controllers/teamController.js';
import { authenticateToken, requireRole } from '../middleware/auth.js';

const router = express.Router();

router.use(authenticateToken);
router.get('/', requireRole('owner'), listTeamMembers);
router.post('/', requireRole('owner'), addTeamMember);
router.patch('/:id', requireRole('owner'), updateTeamMember);
router.get('/audit-logs', requireRole('owner'), listAuditLogs);

export default router;
