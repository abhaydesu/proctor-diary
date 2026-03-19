import express from 'express';
import { addDiaryEntry, getStudentDiaryEntries } from '../controllers/diaryController.js';
import { protect, proctorOnly } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/', protect, proctorOnly, addDiaryEntry);
router.get('/:studentId', protect, getStudentDiaryEntries);

export default router;
