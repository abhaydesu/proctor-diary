import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import connectDB from './database.js';

import authRoutes from './routes/authRoutes.js';
import userRoutes from './routes/userRoutes.js';
import diaryRoutes from './routes/diaryRoutes.js';
import formRoutes from './routes/formRoutes.js';

dotenv.config();

connectDB();

const app = express();

app.use(cors());
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/diary', diaryRoutes);
app.use('/api/forms', formRoutes);

app.get('/', (req, res) => {
  res.send('Proctor Diary API is running');
});

const PORT = process.env.PORT || 5001;

app.listen(PORT, console.log(`Server running on port ${PORT}`));
