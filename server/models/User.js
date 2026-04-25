import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const proctorAssignmentSchema = new mongoose.Schema({
  semester: {
    type: Number,
    required: true,
    min: 1,
    max: 8,
  },
  proctorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
}, { _id: false });

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
  },
  password: {
    type: String,
    required: true,
  },
  role: {
    type: String,
    enum: ['proctor', 'student', 'super_admin'],
    required: true,
  },

  // ── Student-specific fields ──────────────────────────────────────────
  usn: {
    type: String,
    unique: true,
    sparse: true, // only enforced when present (not for proctors/admin)
  },
  dob: {
    type: Date,
  },
  currentSemester: {
    type: Number,
    min: 1,
    max: 8,
    default: 1,
  },
  parents: {
    mother: {
      name: { type: String, default: '' },
      occupation: { type: String, default: '' },
    },
    father: {
      name: { type: String, default: '' },
      occupation: { type: String, default: '' },
    },
  },
  address: {
    permanent: { type: String, default: '' },
    local: { type: String, default: '' },
  },
  contacts: {
    student: {
      phone: { type: String, default: '' },
      email: { type: String, default: '' },
    },
    parent: {
      phone: { type: String, default: '' },
      email: { type: String, default: '' },
    },
    guardian: {
      phone: { type: String, default: '' },
      email: { type: String, default: '' },
    },
  },
  imageBase64: {
    type: String,
    default: '',
  },

  // Semester-wise proctor assignments (managed by super_admin)
  proctorAssignments: [proctorAssignmentSchema],

  // ── Academic Details (filled by student) ────────────────────────
  academicDetails: {
    tenth: {
      percentage: { type: Number, default: null },
      board:      { type: String, default: '' },
      year:       { type: Number, default: null },
      school:     { type: String, default: '' },
    },
    twelfth: {
      percentage: { type: Number, default: null },
      board:      { type: String, default: '' },
      year:       { type: Number, default: null },
      school:     { type: String, default: '' },
    },
    entranceExam: {
      examType: { type: String, enum: ['COMEDK', 'KCET', 'JEE Main', 'JEE Advanced', 'Other', ''], default: '' },
      score:    { type: Number, default: null },
      rank:     { type: Number, default: null },
      year:     { type: Number, default: null },
    },
    semesterCGPA: [
      {
        semester: { type: Number, min: 1, max: 8 },
        cgpa:     { type: Number, min: 0, max: 10 },
        backlogs: { type: Number, default: 0 },
        _id: false,
      }
    ],
    certificates: [
      {
        title: { type: String, required: true },
        fileBase64: { type: String, required: true },
        uploadedAt: { type: Date, default: Date.now },
      }
    ],
  },

}, { timestamps: true });

// Hash password before saving
userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

// Match password method
userSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

// Helper: get proctor for a given semester
userSchema.methods.getProctorForSemester = function (semester) {
  const assignment = this.proctorAssignments.find(a => a.semester === semester);
  return assignment ? assignment.proctorId : null;
};

const User = mongoose.model('User', userSchema);
export default User;
