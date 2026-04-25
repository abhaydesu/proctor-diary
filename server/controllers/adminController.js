import User from '../models/User.js';

// @desc    Get admin stats
// @route   GET /api/admin/stats
// @access  Private/SuperAdmin
export const getStats = async (req, res) => {
  try {
    const totalStudents = await User.countDocuments({ role: 'student' });
    const totalProctors = await User.countDocuments({ role: 'proctor' });

    // Students with at least one assignment
    const assignedStudents = await User.countDocuments({
      role: 'student',
      'proctorAssignments.0': { $exists: true },
    });

    const unassignedStudents = totalStudents - assignedStudents;

    res.json({ totalStudents, totalProctors, assignedStudents, unassignedStudents });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get all students (with proctor assignments populated)
// @route   GET /api/admin/students
// @access  Private/SuperAdmin
export const getAllStudents = async (req, res) => {
  try {
    const students = await User.find({ role: 'student' })
      .select('-password')
      .populate('proctorAssignments.proctorId', 'name email')
      .lean();
    res.json(students);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get all proctors (with student load)
// @route   GET /api/admin/proctors
// @access  Private/SuperAdmin
export const getAllProctors = async (req, res) => {
  try {
    const proctors = await User.find({ role: 'proctor' }).select('-password').lean();

    // For each proctor, count unique students assigned
    const proctorIds = proctors.map(p => p._id);
    const studentCounts = await User.aggregate([
      { $match: { role: 'student', 'proctorAssignments.proctorId': { $in: proctorIds } } },
      { $unwind: '$proctorAssignments' },
      { $group: { _id: '$proctorAssignments.proctorId', count: { $sum: 1 } } },
    ]);

    const countMap = {};
    studentCounts.forEach(sc => { countMap[sc._id.toString()] = sc.count; });

    const result = proctors.map(p => ({
      ...p,
      studentCount: countMap[p._id.toString()] || 0,
    }));

    res.json(result);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Assign a proctor to a student for a semester
// @route   POST /api/admin/assign
// @body    { studentId, semester, proctorId }
// @access  Private/SuperAdmin
export const assignProctor = async (req, res) => {
  const { studentId, semester, proctorId } = req.body;

  if (!studentId || !semester || !proctorId) {
    return res.status(400).json({ message: 'studentId, semester and proctorId are required' });
  }

  try {
    const student = await User.findById(studentId);
    if (!student || student.role !== 'student') {
      return res.status(404).json({ message: 'Student not found' });
    }

    const proctor = await User.findById(proctorId);
    if (!proctor || proctor.role !== 'proctor') {
      return res.status(404).json({ message: 'Proctor not found' });
    }

    // Remove any existing assignment for this semester, then add new one
    student.proctorAssignments = student.proctorAssignments.filter(
      a => a.semester !== parseInt(semester, 10)
    );
    student.proctorAssignments.push({ semester: parseInt(semester, 10), proctorId });

    await student.save();

    const updated = await User.findById(studentId)
      .select('-password')
      .populate('proctorAssignments.proctorId', 'name email');

    res.json(updated);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Remove a proctor assignment for a semester
// @route   DELETE /api/admin/assign
// @body    { studentId, semester }
// @access  Private/SuperAdmin
export const removeAssignment = async (req, res) => {
  const { studentId, semester } = req.body;

  try {
    const student = await User.findById(studentId);
    if (!student || student.role !== 'student') {
      return res.status(404).json({ message: 'Student not found' });
    }

    student.proctorAssignments = student.proctorAssignments.filter(
      a => a.semester !== parseInt(semester, 10)
    );

    await student.save();
    res.json({ message: 'Assignment removed' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Bulk assign a proctor to multiple students for a semester
// @route   POST /api/admin/assign/bulk
// @body    { studentIds: [], semester, proctorId }
// @access  Private/SuperAdmin
export const bulkAssignProctor = async (req, res) => {
  const { studentIds, semester, proctorId } = req.body;

  if (!studentIds?.length || !semester || !proctorId) {
    return res.status(400).json({ message: 'studentIds, semester and proctorId are required' });
  }

  try {
    const sem = parseInt(semester, 10);

    await User.updateMany(
      { _id: { $in: studentIds }, role: 'student' },
      { $pull: { proctorAssignments: { semester: sem } } }
    );

    await User.updateMany(
      { _id: { $in: studentIds }, role: 'student' },
      { $push: { proctorAssignments: { semester: sem, proctorId } } }
    );

    res.json({ message: `Assigned ${studentIds.length} students successfully` });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};
