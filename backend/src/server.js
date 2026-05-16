require('dotenv').config();
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const { v4: uuidv4 } = require('uuid');

const { testConnection } = require('./config/db');
const { getClient: initRedis } = require('./config/redis');
const errorHandler = require('./middleware/errorHandler');

// ── Routes ──────────────────────────────────────────────────────────────────
const authRoutes    = require('./routes/auth');
const subjectRoutes = require('./routes/subjects');
const chapterRoutes = require('./routes/chapters');
const questionRoutes = require('./routes/questions');
const progressRoutes = require('./routes/progress');
const codeRoutes    = require('./routes/code');
const examRoutes    = require('./routes/exams');

const app  = express();
const PORT = process.env.PORT || 5000;

// Trust the first proxy (Cloud Run load balancer) for rate limiting
app.set('trust proxy', 1);

// ── Request ID (for log correlation) ────────────────────────────────────────
app.use((req, res, next) => {
  req.id = uuidv4();
  res.setHeader('X-Request-Id', req.id);
  next();
});

// ── Security Middleware ──────────────────────────────────────────────────────
app.use(helmet({
  contentSecurityPolicy: false, // handled by Next.js on frontend
  crossOriginResourcePolicy: { policy: 'cross-origin' },
}));

const envOrigins = (
  process.env.ALLOWED_ORIGINS ||
  'http://localhost:3000'
).split(',').map(o => o.trim());

const allowedOrigins = [
  ...envOrigins,
  'https://learnwithflow-496316.web.app',
  'https://learnwithflow-496316.firebaseapp.com',
  'https://learnwithflow.jagruth.tech'
];

app.use(cors({
  origin: (origin, cb) => {
    // Allow non-browser requests (mobile, curl, Postman)
    if (!origin) return cb(null, true);
    if (allowedOrigins.includes(origin)) return cb(null, true);
    cb(new Error(`CORS: origin ${origin} not allowed`));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-Id'],
}));

// ── Rate Limiting ────────────────────────────────────────────────────────────
// Strict limiter for auth endpoints (brute-force protection)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  skipSuccessfulRequests: true, // only count failed attempts
  message: { error: 'Too many auth attempts. Please wait 15 minutes.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// General API limiter
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  message: { error: 'Too many requests, please try again later.' },
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => req.path === '/health',
});

// Strict limiter for code execution (expensive)
const codeLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 20,
  message: { error: 'Code execution rate limit exceeded. Please wait 1 minute.' },
});

app.use('/api/', apiLimiter);
app.use('/api/auth', authLimiter);
app.use('/api/code/run', codeLimiter);

// ── Body Parsing ─────────────────────────────────────────────────────────────
app.use(express.json({ limit: '50kb' }));
app.use(express.urlencoded({ extended: true, limit: '50kb' }));

// ── Request Logging ──────────────────────────────────────────────────────────
const morganFormat = process.env.NODE_ENV === 'production'
  ? ':req[x-request-id] :method :url :status :response-time ms'
  : 'dev';
app.use(morgan(morganFormat));

// ── Health Check ─────────────────────────────────────────────────────────────
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    env: process.env.NODE_ENV,
  });
});

// ── API Routes ───────────────────────────────────────────────────────────────
app.use('/api/auth',      authRoutes);
app.use('/api/subjects',  subjectRoutes);
app.use('/api/chapters',  chapterRoutes);
app.use('/api/questions', questionRoutes);
app.use('/api/progress',  progressRoutes);
app.use('/api/code',      codeRoutes);
app.use('/api/exams',     examRoutes);

// ── 404 Handler ───────────────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// ── Global Error Handler ──────────────────────────────────────────────────────
app.use(errorHandler);

// ── Start Server ──────────────────────────────────────────────────────────────
async function startServer() {
  await testConnection();
  initRedis(); // init Redis (non-blocking — fails gracefully)
  app.listen(PORT, () => {
    console.log(`\n🚀 LearnWithFlow API running on port ${PORT}`);
    console.log(`   ENV:    ${process.env.NODE_ENV}`);
    console.log(`   CORS:   ${allowedOrigins.join(', ')}`);
    console.log(`   Health: http://localhost:${PORT}/health\n`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

module.exports = app;
