import express from 'express';
import { createForm, getForms, submitResponse, getFormResponses, getMyResponses } from '../controllers/formController.js';
import { protect, proctorOnly, studentOnly } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/my-responses', protect, studentOnly, getMyResponses);

router.route('/')
  .post(protect, proctorOnly, createForm)
  .get(protect, getForms);

router.route('/:id/responses')
  .post(protect, studentOnly, submitResponse)
  .get(protect, proctorOnly, getFormResponses);

export default router;
