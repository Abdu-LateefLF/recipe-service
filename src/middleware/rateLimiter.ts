import { Request, Response, NextFunction } from 'express';
import cacheClient from '../cache/cacheClient.js';
import cacheKeys from '../cache/cacheKeys.js';
import logger from '../utils/logger.js';

function rateLimiter(windowSeconds: number, max: number, path?: string) {
    return async (req: Request, res: Response, next: NextFunction) => {
        const ip = req.ip;
        if (!ip) {
            logger.warn('Could not determine IP address for rate limiting');
            return res.status(400).json({ message: 'Could not determine IP address for rate limiting' });
        }

        const key = cacheKeys.getRateLimitCacheKey(ip, path);

        try {
            const currentCount = await cacheClient.incr(key);
            if (currentCount === 1) {
                await cacheClient.expire(key, windowSeconds);
            }

            if (currentCount > max) {
                logger.warn({ ip, currentCount }, 'Rate limit exceeded');
                return res.status(429).json({ message: 'Too many requests, please try again later' });
            }

            next();
        } catch (error) {
            logger.error(error, 'Error occurred while rate limiting');
            return res.status(500).json({ message: 'Internal server error' });
        }

    }
}

export const globalRateLimiter = rateLimiter(60, 100); // Limit to 100 requests per minute per IP address

export default rateLimiter;