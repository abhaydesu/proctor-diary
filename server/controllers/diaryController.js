import DiaryEntry from '../models/DiaryEntry.js';
import User from '../models/User.js';

// @desc    Add a diary entry (can be multiple students)
// @route   POST /api/diary
// @access  Private/Proctor
export const addDiaryEntry = async (req, res) => {
  const { studentIds, topic, notes } = req.body;
  const proctorId = req.user._id;

  if (!studentIds || !Array.isArray(studentIds) || studentIds.length === 0) {
    return res.status(400).json({ message: 'No students selected' });
  }

  try {
    const entries = [];
    for (const studentId of studentIds) {
      const student = await User.findById(studentId);
      if (student && student.role === 'student' && student.proctorId.toString() === proctorId.toString()) {
        const entry = await DiaryEntry.create({
          student: studentId,
          proctor: proctorId,
          topic,
          notes,
        });
        entries.push(entry);
      }
    }

    res.status(201).json({ message: `${entries.length} entries recorded.`, entries });
  } catch (error) {
    console.error('Bulk Diary Error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get diary entries for a student
// @route   GET /api/diary/:studentId
// @access  Private
export const getStudentDiaryEntries = async (req, res) => {
  const { studentId } = req.params;

  try {
    // If user is a student, they can only view their own diary
    if (req.user.role === 'student' && req.user._id.toString() !== studentId) {
      return res.status(403).json({ message: 'Not authorized to view this diary' });
    }

    // If user is a proctor, check if the student is assigned to them
    if (req.user.role === 'proctor') {
      const student = await User.findById(studentId);
      if (!student || student.proctorId.toString() !== req.user._id.toString()) {
        return res.status(403).json({ message: 'Not authorized to view this diary' });
      }
    }

    const entries = await DiaryEntry.find({ student: studentId }).sort({ date: -1 }).populate('proctor', 'name');
    res.json(entries);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};
