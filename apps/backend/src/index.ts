import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import dotenv from 'dotenv';

import authRoutes from './routes/auth';
import detectRoutes from './routes/detect';
import subscribeRoutes from './routes/subscribe';
import adminRoutes from './routes/admin';
import userRoutes from './routes/user';
import { authenticate } from './middleware/auth';

dotenv.config();

const app = express();
const port = process.env.PORT || 3001;

app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

// Auth Routes
app.use('/api/v1/auth', authRoutes);

// Detection Routes
app.use('/api/v1/detect', authenticate, detectRoutes);

// Subscription Routes
app.use('/api/v1/subscribe', subscribeRoutes);

// User Routes
app.use('/api/v1/user', userRoutes);

// Admin Routes
app.use('/api/v1/admin', adminRoutes);

app.listen(port, () => {
  console.log(`VeriText Backend listening on port ${port}`);
});
