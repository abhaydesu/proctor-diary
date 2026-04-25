import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from './models/User.js';

dotenv.config();

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/proctor-diary';

async function check() {
  await mongoose.connect(MONGO_URI);
  const count = await User.countDocuments({});
  console.log('Total Users:', count);
  const admin = await User.findOne({ role: 'super_admin' });
  console.log('Super Admin found:', admin ? admin.email : 'No');
  await mongoose.disconnect();
  process.exit(0);
}

check();
