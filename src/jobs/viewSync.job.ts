import cacheKeys from "../cache/cacheKeys.js";
import cacheClient from "../cache/cacheClient.js";
import logger from "../utils/logger.js";
import recipeRepository from "../repository/recipe.repository.js";

async function viewSyncJob() {
    logger.info('Running view sync job...');

    const viewCountKeysPattern = cacheKeys.getViewCountCacheKeyPattern();
    const viewCounts = await cacheClient.zScan(viewCountKeysPattern, 100);

    const recipeCacheKeys = [];

    for (const { key, value } of viewCounts) {
        const id = cacheKeys.getIdFromViewCountCacheKey(key);
        if (!id) {
            logger.warn({ key }, 'Skipping invalid view count cache key');
            continue;
        }

        const viewCount = parseInt(value, 10);
        if (isNaN(viewCount)) {
            logger.warn({ key, value }, 'Skipping view count cache key with non-numeric value');
            continue;
        }

        try {
            await recipeRepository.incrementViewCount(id, viewCount);
            await cacheClient.del(key);

            const recipeCacheKey = cacheKeys.getRecipeCacheKey(id);
            recipeCacheKeys.push(recipeCacheKey);

            logger.info({ id, viewCount }, 'Synced view count to database and cleared cache');
        } catch (error) {
            logger.error(error, 'Error syncing view count to database', { id, viewCount });
        }
    }

    if (recipeCacheKeys.length > 0) {
        try {
            await cacheClient.del(...recipeCacheKeys);
            logger.info({ count: recipeCacheKeys.length }, 'Cleared recipe caches for updated view counts');
        } catch (error) {
            logger.error(error, 'Error clearing recipe caches after view sync', { keys: recipeCacheKeys });
        }
    }

    logger.info('View sync job completed');
}

export default viewSyncJob;