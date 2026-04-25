import mongoose from 'mongoose';

const formSchema = new mongoose.Schema({
  proctor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  title: {
    type: String,
    required: true,
  },
  description: {
    type: String,
  },
  questions: [{
    type: String,
    required: true,
  }],
  targetSemesters: [{
    type: Number,
    min: 1,
    max: 8,
  }],
  isMeeting: {
    type: Boolean,
    default: false,
  },
  meetingDetails: {
    date: { type: String },
    time: { type: String },
    room: { type: String },
  },
  reportData: {
    academicYear: { type: String },
    semesterType: { type: String },
    meetingNumber: { type: String },
    mentorName: { type: String },
    date: { type: String },
    description: { type: String },
    agenda: [{ item: String, comments: String }],
    absentees: [{ usn: String, name: String, remarks: String, action: String }],
    remarks: { type: String },
    photoBase64: { type: String },
  },
}, { timestamps: true });

const Form = mongoose.model('Form', formSchema);
export default Form;
