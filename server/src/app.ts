import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import booksRouter from './routes/books';
import membersRouter from './routes/members';
import borrowsRouter from './routes/borrows';
import { errorHandler } from './middleware/errorHandler';

const app = express();

// ─── Security middleware (order matters) ────────────────────────────────

// 1. helmet — security headers. Override the default Cross-Origin-Resource-Policy
//    so that the CORS allowlist below actually permits direct cross-origin
//    browser fetches (helmet's default `same-origin` would silently block them).
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
}));

// 2. rate limit — FIRST among request-handling middleware so flooding traffic
//    is rejected with constant work before any parse/CORS/auth cost is paid.
app.use(rateLimit({
  windowMs: 60_000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests, please try again later' },
}));

// 3. CORS — restrict cross-origin browser requests to the Vite dev client.
app.use(cors({ origin: 'http://localhost:5173' }));

// 4. JSON body parser — capped at 16kb to bound memory per request.
app.use(express.json({ limit: '16kb' }));

// ─── Routes ─────────────────────────────────────────────────────────────
app.use('/api/books',   booksRouter);
app.use('/api/members', membersRouter);
app.use('/api/borrows', borrowsRouter);

app.use(errorHandler);

export default app;
