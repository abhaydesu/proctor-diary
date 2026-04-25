import Form from '../models/Form.js';
import Response from '../models/Response.js';
import User from '../models/User.js';

// @desc    Create a new form
// @route   POST /api/forms
// @access  Private/Proctor
export const createForm = async (req, res) => {
  const { title, description, questions, targetSemesters, isMeeting, meetingDetails } = req.body;

  try {
    const form = await Form.create({
      proctor: req.user._id,
      title,
      description,
      questions,
      targetSemesters,
      isMeeting,
      meetingDetails,
    });
    res.status(201).json(form);
  } catch (error) {
    console.error('Create Form Error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Get all forms (for students assigned to this proctor or for the proctor themselves)
// @route   GET /api/forms
// @access  Private
export const getForms = async (req, res) => {
  try {
    let forms;
    if (req.user.role === 'proctor') {
      forms = await Form.find({ proctor: req.user._id }).sort({ createdAt: -1 });
    } else {
      // Student sees forms from all their assigned proctors
      const assignments = req.user.proctorAssignments || [];
      const myProctorIds = assignments.map(a => a.proctorId);

      if (myProctorIds.length === 0) {
        return res.json([]);
      }

      const allForms = await Form.find({ proctor: { $in: myProctorIds } }).sort({ createdAt: -1 });

      // Filter out forms the student has already responded to
      const responses = await Response.find({ student: req.user._id }).select('form');
      const respondedFormIds = responses.map(r => r.form.toString());

      forms = allForms.filter(f => {
        // Already responded? Skip.
        if (respondedFormIds.includes(f._id.toString())) return false;

        // If the form targets specific semesters, check the student is
        // assigned to THIS FORM'S proctor for one of those semesters.
        if (f.targetSemesters && f.targetSemesters.length > 0) {
          const formProctorId = f.proctor.toString();
          const hasMatchingAssignment = assignments.some(
            a => a.proctorId.toString() === formProctorId &&
                 f.targetSemesters.includes(a.semester)
          );
          if (!hasMatchingAssignment) return false;
        }
        return true;
      });
    }
    res.json(forms);
  } catch (error) {
    console.error('getForms error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Submit a form response
// @route   POST /api/forms/:id/responses
// @access  Private/Student
export const submitResponse = async (req, res) => {
  const { answers } = req.body;
  const formId = req.params.id;

  try {
    const form = await Form.findById(formId);
    if (!form) return res.status(404).json({ message: 'Form not found' });

    // Check if duplicate
    const existingResponse = await Response.findOne({ form: formId, student: req.user._id });
    if (existingResponse) {
      return res.status(400).json({ message: 'Response already submitted for this form' });
    }

    const response = await Response.create({
      form: formId,
      student: req.user._id,
      answers,
    });
    res.status(201).json(response);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get responses for a form
// @route   GET /api/forms/:id/responses
// @access  Private/Proctor
export const getFormResponses = async (req, res) => {
  try {
    const responses = await Response.find({ form: req.params.id })
      .populate('student', 'name email')
      .sort({ createdAt: -1 });
    res.json(responses);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get current student's responses
// @route   GET /api/forms/my-responses
// @access  Private/Student
export const getMyResponses = async (req, res) => {
  try {
    const responses = await Response.find({ student: req.user._id })
      .populate('form', 'title description')
      .sort({ createdAt: -1 });
    res.json(responses);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Save report data to a meeting form
// @route   PUT /api/forms/:id/report
// @access  Private/Proctor
export const saveReport = async (req, res) => {
  try {
    const form = await Form.findById(req.params.id);
    if (!form) return res.status(404).json({ message: 'Meeting form not found' });
    if (form.proctor.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }
    
    form.reportData = req.body;
    await form.save();
    res.json(form);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};
