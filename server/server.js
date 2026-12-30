require('dotenv').config();
require('express-async-errors');

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const chatRoutes = require('./routes/chatRoutes');

const connectDB = require('./config/db');
const uploadsDir = require('./config/uploadsDir');
const authRoutes = require('./routes/authRoutes');
const doubtRoutes = require('./routes/doubtRoutes');
const errorHandler = require('./middleware/errorHandler');

const app = express();

if (!process.env.VERCEL) connectDB();

app.use(helmet());
app.use(cors({
  origin: ['http://localhost:5173', 'http://localhost:3000'],
  credentials: true,
}));

if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
}

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use('/uploads', express.static(uploadsDir));

app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'AI Doubt Solver API is running' });
});

// Vercel starts the app per request, so wait for the database before using it.
// Mongoose reuses the connection when there already is one.
if (process.env.VERCEL) {
  app.use('/api', async (req, res, next) => {
    await connectDB();
    next();
  });
}

app.use('/api/auth', authRoutes);
app.use('/api/chats', chatRoutes);
app.use('/api/doubts', doubtRoutes);

app.use(errorHandler);

// Vercel handles the listening itself and only needs the exported app
if (!process.env.VERCEL) {
  const PORT = process.env.PORT || 5000;
  const server = app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
    console.log(`Server URL:  http://localhost:${PORT}`);
    console.log('Website URL: http://localhost:5173 (start it with "npm run dev" in the client folder)');
  });

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.error(`Port ${PORT} is already in use. The server is probably already running in another terminal: stop that one first.`);
    } else {
      console.error(err);
    }
    process.exit(1);
  });
}

module.exports = app;
