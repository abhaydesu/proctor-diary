import User from '../models/User.js';

// @desc    Get assigned students for a proctor (optionally filtered by semester)
// @route   GET /api/users/students?semester=N
// @access  Private/Proctor
export const getAssignedStudents = async (req, res) => {
  try {
    const { semester } = req.query;

    // Find all students who have this proctor assigned
    let query = {
      role: 'student',
      'proctorAssignments.proctorId': req.user._id,
    };

    let students = await User.find(query).select('-password -imageBase64').lean();

    // If semester filter requested, further filter the list
    if (semester) {
      const sem = parseInt(semester, 10);
      students = students.filter(s =>
        s.proctorAssignments.some(a => a.proctorId.toString() === req.user._id.toString() && a.semester === sem)
      );
    }

    res.json(students);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get all proctors for registration / admin dropdowns
// @route   GET /api/users/proctors
// @access  Public
export const getProctors = async (req, res) => {
  try {
    const proctors = await User.find({ role: 'proctor' }).select('name email');
    res.json(proctors);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get all proctors with full data
// @route   GET /api/users/proctors/all
// @access  Private/Proctor
export const getAllProctors = async (req, res) => {
  try {
    const proctors = await User.find({ role: 'proctor' }).select('-password');
    res.json(proctors);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};
// @desc    Get current user profile
// @route   GET /api/users/profile
// @access  Private
export const getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-password').populate('proctorAssignments.proctorId', 'name email');
    if (user) {
      res.json(user);
    } else {
      res.status(404).json({ message: 'User not found' });
    }
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};
// @desc    Update current student's academic details
// @route   PUT /api/users/academic
// @access  Private/Student
export const updateAcademics = async (req, res) => {
  try {
    const { tenth, twelfth, entranceExam, semesterCGPA } = req.body;

    const update = { academicDetails: {} };
    if (tenth)        update.academicDetails.tenth        = tenth;
    if (twelfth)      update.academicDetails.twelfth      = twelfth;
    if (entranceExam) update.academicDetails.entranceExam = entranceExam;
    if (semesterCGPA) update.academicDetails.semesterCGPA = semesterCGPA;

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $set: update },
      { new: true, runValidators: true }
    ).select('-password');

    res.json(user);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get a specific student's academic details (for proctor)
// @route   GET /api/users/:studentId/academic
// @access  Private/Proctor
export const getStudentAcademics = async (req, res) => {
  try {
    const student = await User.findById(req.params.studentId)
      .select('name usn currentSemester academicDetails')
      .lean();

    if (!student || student.role === 'proctor') {
      return res.status(404).json({ message: 'Student not found' });
    }

    // Verify the requesting proctor is actually assigned to this student
    const fullStudent = await User.findById(req.params.studentId).select('proctorAssignments');
    const isAssigned = fullStudent.proctorAssignments.some(
      a => a.proctorId.toString() === req.user._id.toString()
    );
    if (!isAssigned) {
      return res.status(403).json({ message: 'Not assigned to this student' });
    }

    res.json(student);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Add a certificate to current student
// @route   POST /api/users/certificates
// @access  Private/Student
export const addCertificate = async (req, res) => {
  try {
    const { title, fileBase64 } = req.body;
    if (!title || !fileBase64) {
      return res.status(400).json({ message: 'Title and file are required' });
    }

    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    user.academicDetails.certificates.push({ title, fileBase64 });
    await user.save();

    res.status(201).json(user.academicDetails.certificates);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error check payload size' });
  }
};

// @desc    Delete a certificate from current student
// @route   DELETE /api/users/certificates/:certId
// @access  Private/Student
export const deleteCertificate = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    user.academicDetails.certificates = user.academicDetails.certificates.filter(
      (cert) => cert._id.toString() !== req.params.certId
    );
    await user.save();

    res.json(user.academicDetails.certificates);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};
