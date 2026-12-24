import express, { Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import path from 'path';
import { env } from './config/env';
import { connectDB } from './config/db';
import { ensureDemoSeeded } from './utils/seed';
import apiRouter from './routes';
import { errorHandler } from './middleware/errorHandler';

export const app = express();

// Trust reverse proxy headers (required behind Render / Nginx for express-rate-limit)
app.set('trust proxy', 1);

// Security Headers
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

// CORS Configuration
const origins = env.ALLOWED_ORIGINS.split(',').map((o) => o.trim());
app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (like mobile apps, curl, postman) or matched allowed origins
      if (
        !origin ||
        origins.includes(origin) ||
        origin.startsWith('http://localhost:') ||
        origin.startsWith('http://127.0.0.1:') ||
        (process.env.ALLOW_RENDER_ORIGINS === 'true' &&
          origin.startsWith('https://') &&
          origin.endsWith('.onrender.com'))
      ) {
        callback(null, true);
      } else {
        callback(new Error('Blocked by CORS policy'));
      }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

// Global Rate Limiting
const globalLimiter = rateLimit({
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  max: env.RATE_LIMIT_MAX_REQUESTS,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests from this IP, please try again later.' },
});

// Stricter Rate Limiter for Authentication
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: { error: 'Too many authentication attempts. Please try again after 15 minutes.' },
});

app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));

// Apply rate limiters
app.use('/api', globalLimiter);
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);

// Mount API routes
app.use('/api', apiRouter);

// 404 handler for undefined endpoints
app.use((req: Request, res: Response) => {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.originalUrl}` });
});

// Centralized Error Handler
app.use(errorHandler);

// Start server function
export async function startServer() {
  const dbConnected = await connectDB();
  if (dbConnected) {
    await ensureDemoSeeded();
  }

  const server = app.listen(env.PORT, () => {
    console.log(`=======================================================`);
    console.log(`SkillMatch AI Backend API running on port ${env.PORT}`);
    console.log(`Environment : ${env.NODE_ENV}`);
    console.log(`ML Service  : ${env.ML_SERVICE_URL}`);
    console.log(`=======================================================`);
  });

  return server;
}

if (process.env.NODE_ENV !== 'test') {
  startServer();
}
