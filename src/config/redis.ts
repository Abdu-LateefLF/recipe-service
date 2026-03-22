import { createClient } from 'redis';
import logger from '../utils/logger.js';

const redisClient = createClient({
  url: process.env.REDIS_URL || 'redis://localhost:6379',
});

redisClient.on('error', (err: any) => {
  logger.error(err, 'Redis Client Error');
});

// Defer connection to avoid blocking startup
(async () => {
  try {
    await redisClient.connect();
    logger.info('Connected to Redis');
  } catch (err: any) {
    logger.error(err, 'Error connecting to Redis');
  }
})();

export default redisClient;