import express from 'express';
import {
  getStats,
  getAllStudents,
  getAllProctors,
  assignProctor,
  removeAssignment,
  bulkAssignProctor,
} from '../controllers/adminController.js';
import { protect, superAdminOnly } from '../middleware/authMiddleware.js';

const router = express.Router();

// All admin routes require auth + super_admin role
router.use(protect, superAdminOnly);

router.get('/stats', getStats);
router.get('/students', getAllStudents);
router.get('/proctors', getAllProctors);
router.post('/assign', assignProctor);
router.delete('/assign', removeAssignment);
router.post('/assign/bulk', bulkAssignProctor);

export default router;
