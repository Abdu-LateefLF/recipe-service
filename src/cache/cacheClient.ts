import redisClient from "../config/redis.js";
import logger from "../utils/logger.js";

class CacheClient {
    async get(key: string): Promise<string | null> {
        try {
            const value = await redisClient.get(key);
            return value;
        } catch (error) {
            logger.error(error, 'Error getting cache for key: ' + key);
            return null;
        }
    }

    async getJson<T>(key: string): Promise<T | null> {
        const value = await this.get(key);
        if (value) {
            try {
                return JSON.parse(value) as T;
            } catch (error) {
                logger.error(error, 'Error parsing JSON cache for key: ' + key);
                return null;
            }
        }
        return null;
    }

    async mGet(keys: string[]): Promise<(string | null)[]> {
        try {
            const values = await redisClient.mGet(keys);
            return values;
        } catch (error) {
            logger.error(error, 'Error getting multiple cache keys: ' + keys.join(', '));
            return keys.map(() => null);
        }
    }

    async set(key: string, value: string, ttlSeconds?: number, nx?: boolean): Promise<boolean> {
        try {
            const result = await redisClient.set(key, value, {
                EX: ttlSeconds,
                NX: nx
            });
            logger.info({ key, ttlSeconds, nx, result }, 'Set cache key');
            return result === '1';
        } catch (error) {
            logger.error(error, 'Error setting cache for key: ' + key);
            return false;
        }
    }

    async incr(key: string): Promise<number> {
        try {
            return await redisClient.incr(key);
        } catch (error) {
            logger.error(error, 'Error incrementing cache for key: ' + key);
            return 0;
        }
    }

    async del(...keys: string[]): Promise<void> {
        try {
            const result = await redisClient.del(keys);
            for (const key of keys) {
                if (result === 0) {
                    logger.warn('Cache key not found for deletion: ' + key);
                }
            }
        } catch (error) {
            logger.error(error, 'Error deleting cache for keys: ' + keys.join(', '));
        }
    }

    async zAdd(key: string, scoreValuePairs: { score: number; value: string }[], ttlSeconds?: number): Promise<void> {
        try {
            await redisClient.zAdd(key, scoreValuePairs);
            if (ttlSeconds) {
                await redisClient.expire(key, ttlSeconds);
            }
        } catch (error) {
            logger.error(error, 'Error adding to sorted set cache for key: ' + key);
        }
    }

    async zRange(key: string, start: number, stop: number, rev?: boolean): Promise<string[]> {
        try {
            return await redisClient.zRange(key, start, stop, { REV: rev });
        } catch (error) {
            logger.error(error, 'Error getting range from sorted set cache for key: ' + key);
            return [];
        }
    }

    async zRangeJson<T>(key: string, start: number, stop: number, rev?: boolean): Promise<T[] | null> {
        const members = await this.zRange(key, start, stop, rev);
        if (members.length === 0) {
            return null;
        }

        return members.map(member => {
            try {
                return JSON.parse(member) as T;
            } catch (error) {
                logger.error(error, 'Error parsing JSON from sorted set cache for key: ' + key);
                return null;
            }
        }).filter(item => item !== null) as T[];
    }

    async zScan(match: string, count: number = 100): Promise<{ key: string;  value: string }[]> {
        try {
            const results: { key: string; value: string }[] = [];
            const allKeys: string[] = [];
            
            for await (const keys of redisClient.scanIterator({ MATCH: match, COUNT: count })) {
                allKeys.push(...keys);
            }

            logger.info({ match, count, keysFound: allKeys.length, keys: allKeys }, 'Scanned sorted set cache with match');   

            if (allKeys.length === 0) {
                return [];
            }

            const values = await this.mGet(allKeys);

            for (let i = 0; i < allKeys.length; i++) {
                const key = allKeys[i];
                const value = values[i];
                if (value) {
                    results.push({ key, value });
                }
            }

            return results;
        } catch (error) {
            logger.error(error, 'Error scanning sorted set cache with match: ' + match);
            return [];
        }
    }

    async expire(key: string, ttlSeconds: number): Promise<void> {
        try {
            const result = await redisClient.expire(key, ttlSeconds, "NX");
            if (result === 0) {
                logger.warn('Cache key not found for setting expiration: ' + key);
            }
        } catch (error) {
            logger.error(error, 'Error setting expiration for cache key: ' + key);
        }
    }
}

const cacheClient = new CacheClient();
export default cacheClient;