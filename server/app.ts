import express from 'express';
import { apiRouter } from './routes/api.js';

export const app = express();

app.set('trust proxy', 1);
app.use(express.json({ limit: '2mb' }));
app.use('/api', apiRouter);
