require('dotenv').config();
const express = require('express');
const cors = require('cors');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
const http = require('http');
const { Server: IOServer } = require('socket.io');
const app = express();
const server = http.createServer(app);
const path = require('path');
const fs = require('fs');
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use(compression({
  level: 6,
  threshold: 1024,
  filter: (req, res) => {
    if (req.headers['x-no-compression']) {
      return false;
    }
    return compression.filter(req, res);
  }
}));

const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, 
  max: 5000,
  message: {
    success: false,
    message: 'Too many requests from this IP, please try again in 15 minutes'
  },
  standardHeaders: true,
  legacyHeaders: false
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: {
    success: false,
    message: 'Too many failed login attempts, please try again in 15 minutes'
  },
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true
});

app.use(generalLimiter);

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || origin.startsWith('http://localhost:')) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  optionsSuccessStatus: 200 
}));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));
let performanceMonitor = null;
try {
  performanceMonitor = require('./middleware/performanceMonitor');
  app.use(performanceMonitor.trackRequest());
  console.log('✅ Performance monitoring loaded');
} catch (error) {
  console.log('⚠️ Performance monitoring not available:', error.message);
}
if (process.env.NODE_ENV !== 'production') {
  app.use((req, res, next) => {
    console.log(`${new Date().toISOString()} - ${req.method} ${req.path} - IP: ${req.ip}`);
    next();
  });
}

app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  next();
});

// Database status check
let dbStatus = 'disabled';
let poolPromise = null;

try {
  const { poolPromise: dbPool } = require('./config/db');
  poolPromise = dbPool;
  dbStatus = 'connecting';
  
  poolPromise.then(() => {
    dbStatus = 'connected';
    console.log('✅ Database connected - SQL Server');
  }).catch(err => {
    dbStatus = 'error';
    console.error('❌ Database connection failed:', err.message);
  });
} catch (error) {
  dbStatus = 'disabled';
  console.log('⚠️ Database disabled - using mock data');
}

app.get('/', async (req, res) => {
  let dbTest = null;
  
  if (dbStatus === 'connected' && poolPromise) {
    try {
      const pool = await poolPromise;
      const result = await pool.request().query('SELECT GETDATE() AS Now');
      dbTest = result.recordset[0];
    } catch (err) {
      dbTest = { error: 'Database query failed' };
    }
  }
  
  res.json({
    success: true,
  message: 'Social Media Backend API is running',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    database: {
      status: dbStatus,
      test: dbTest
    },
    performance: performanceMonitor ? 'active' : 'disabled'
  });
});


app.use('/api/auth', require('./routes/auth/authRoutes'));
app.use('/api/posts', require('./routes/social/postRoutes'));
app.use('/api/comments', require('./routes/social/commentRoutes'));
app.use('/api/messages', require('./routes/social/messageRoutes'));
app.use('/api/reactions', require('./routes/social/reactionRoutes'));
app.use('/api/shares', require('./routes/social/shareRoutes'));
app.use('/api/stories', require('./routes/social/storyRoutes'));
app.use('/api/notifications', require('./routes/social/notificationRoutes'));
app.use('/api/booking-posts', require('./routes/social/bookingPostRoutes'));
app.use('/api/debug', require('./routes/debug/debugRoutes'));
app.use('/api/users', require('./routes/social/followRoutes'));
app.use('/api/users', require('./routes/auth/userRoutes'));
app.use('/api/areas', require('./routes/sport/areaRoutes'));
app.use('/api/facilities', require('./routes/sport/facilityRoutes'));
app.use('/api/sport-fields', require('./routes/sport/sportFieldRoutes'));
app.use('/api/sport-types', require('./routes/sport/sportTypeRoutes'));
app.use('/api/bookings', require('./routes/sport/bookingRoutes'));
app.use('/api/customers', require('./routes/sport/customerRoutes'));
app.use('/api/feedback', require('./routes/sport/feedbackRoutes')); 
app.use('/api/ratings', require('./routes/sport/ratingRoutes'));
app.use('/api/roles', require('./routes/auth/roleRoutes'));
app.use('/api/livestreams', require('./routes/livestream/livestreamRoutes'));
console.log('ℹ️ Debug upload routes removed from server build');
app.get('/api/internal/file-exists', (req, res) => {
  try {
    const p = String(req.query.path || '').trim();
    if (!p) return res.status(200).json({ success: true, exists: false });
    if (p.includes('..')) return res.status(400).json({ success: false, message: 'Invalid path' });

    const safeRelative = p.replace(/^\/+/, '');
    const full = path.join(__dirname, 'uploads', safeRelative);
    fs.access(full, fs.constants.R_OK, (err) => {
      if (err) return res.status(200).json({ success: true, exists: false });
      return res.status(200).json({ success: true, exists: true });
    });
  } catch (e) {
    console.error('file-exists error', e && e.message);
    return res.status(500).json({ success: false, message: 'Internal error' });
  }
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.originalUrl} not found`
  });
});
app.use((error, req, res, next) => {
  console.error('Server Error:', error);
  res.status(500).json({
    success: false,
    message: error.message
  });
});
const io = new IOServer(server, {
  cors: {
    origin: (origin, callback) => {
      if (!origin || origin.startsWith('http://localhost:')) callback(null, true);
      else callback(new Error('Not allowed by CORS'));
    },
    methods: ['GET', 'POST']
  }
});

try {
  const signaling = require('./lib/signaling');
  signaling.init(io);
  console.log('✅ Signaling initialized');
} catch (e) {
  console.warn('⚠️ Signaling module not available:', e.message);
}

const port = process.env.PORT || 5000;
server.listen(port, () => {
  console.log('🚀 Social Media Backend Server running on http://localhost:' + port);
  console.log('✅ All routes loaded - Database integration only');
  console.log('📝 Ready for database operations and real-time signaling');
  try {
    const ScheduledJobs = require('./lib/scheduledJobs');
    ScheduledJobs.start();
  } catch (error) {
    console.warn('⚠️ Scheduled jobs not started:', error.message);
  }
});

module.exports = server;