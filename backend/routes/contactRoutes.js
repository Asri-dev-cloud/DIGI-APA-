import express from 'express';
import {
  createContact,
  deleteContact,
  getContactDetail,
  listContacts,
  updateContact,
} from '../controllers/contactController.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

router.use(authenticateToken);
router.get('/', listContacts);
router.get('/:id', getContactDetail);
router.post('/', createContact);
router.put('/:id', updateContact);
router.delete('/:id', deleteContact);

export default router;
