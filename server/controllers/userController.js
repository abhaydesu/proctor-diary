import User from '../models/User.js';

// @desc    Get assigned students for a proctor
// @route   GET /api/users/students
// @access  Private/Proctor
export const getAssignedStudents = async (req, res) => {
  try {
    const students = await User.find({ role: 'student', proctorId: req.user._id }).select('-password');
    res.json(students);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get all proctors for registration dropdown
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

// @desc    Get all proctors
// @route   GET /api/users/proctors
// @access  Public
export const getAllProctors = async (req, res) => {
  try {
    const proctors = await User.find({ role: 'proctor' }).select('-password');
    res.json(proctors);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};
