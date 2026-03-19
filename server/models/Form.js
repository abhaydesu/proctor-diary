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
}, { timestamps: true });

const Form = mongoose.model('Form', formSchema);
export default Form;
