import dotenv from 'dotenv';
import express from 'express';
import { ConnectDB } from './config/db.js';
import authRoutes from './routes/auth.routes.js';
import userRoutes from './routes/user.routes.js';
import carRecordRoutes from "./routes/record.routes.js";
import mediaRoutes from './routes/media.routes.js';
dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

await ConnectDB();

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true })); // For parsing application/x-www-form-urlencoded

// CORS middleware for cross-origin requests
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, PATCH, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
  if (req.method === 'OPTIONS') {
    res.sendStatus(200);
  } else {
    next();
  }
});

// Debug middleware to log all requests
app.use((req, res, next) => {
  console.log(`[SERVER] ${req.method} ${req.path} - Content-Type: ${req.headers['content-type']}`);
  next();
});

// Routes
app.use('/auth', authRoutes);
app.use('/user', userRoutes);
app.use('/record', carRecordRoutes);
app.use('/media', mediaRoutes);

// Sample route
app.get('/', (_req, res) => {
  res.send('API is running');
});

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
