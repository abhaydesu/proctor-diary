import express from 'express';
import { getAssignedStudents, getAllProctors } from '../controllers/userController.js';
import { protect, proctorOnly } from '../middleware/authMiddleware.js';

const router = express.Router();

// Get students assigned to a proctor
router.get('/students', protect, proctorOnly, getAssignedStudents);

// Get all proctors (public, for registration)
router.get('/proctors', getAllProctors);

export default router;
