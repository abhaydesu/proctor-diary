import express from 'express';
import { getAssignedStudents, getProctors, getProfile, updateAcademics, getStudentAcademics, addCertificate, deleteCertificate } from '../controllers/userController.js';
import { protect, proctorOnly, studentOnly } from '../middleware/authMiddleware.js';

const router = express.Router();

// Get current user profile (any authenticated user)
router.get('/profile', protect, getProfile);

// Student: update own academic details
router.put('/academic', protect, studentOnly, updateAcademics);

// Student: Add a certificate
router.post('/certificates', protect, studentOnly, addCertificate);

// Student: Delete a certificate
router.delete('/certificates/:certId', protect, studentOnly, deleteCertificate);

// Proctor: view a specific student's academic details
router.get('/:studentId/academic', protect, proctorOnly, getStudentAcademics);

// Get students assigned to the currently logged-in proctor (supports ?semester=N query)
router.get('/students', protect, proctorOnly, getAssignedStudents);

// Get all proctors (public, for registration/admin dropdowns)
router.get('/proctors', getProctors);

export default router;
