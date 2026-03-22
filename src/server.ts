import express from 'express';
import recipeRoutes from './routes/recipe.route.js';
import pool from './config/db.js';
import logger from './utils/logger.js';
import cron from 'node-cron';
import viewSyncJob from './jobs/viewSync.job.js';
import redisClient from './config/redis.js';
import { globalRateLimiter } from './middleware/rateLimiter.js';

const app = express();

app.use(express.json());
app.use(globalRateLimiter);

// Routes
app.use('/recipes', recipeRoutes);

app.get('/', (req, res) => {
  res.send('Hello World!');
});

app.get('/health', (req, res) => {
  res.status(200).send('OK');
});

// Background job for syncing view counts
cron.schedule('*/30 * * * * *', viewSyncJob);

// Start the server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  logger.info(`Server is running on port ${PORT}`);
});

// Graceful shutdown
async function gracefulShutdown() {
  logger.info('Received shutdown signal, shutting down gracefully...');
  redisClient.destroy();
  await pool.end();
  process.exit(0);
}
process.on('SIGINT', gracefulShutdown);
process.on('SIGTERM', gracefulShutdown);