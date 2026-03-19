import mongoose from 'mongoose';

const responseSchema = new mongoose.Schema({
  form: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Form',
    required: true,
  },
  student: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  answers: [{
    question: String,
    answer: String,
  }],
}, { timestamps: true });

const Response = mongoose.model('Response', responseSchema);
export default Response;
