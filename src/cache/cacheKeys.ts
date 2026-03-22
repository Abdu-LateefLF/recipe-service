class CacheKeys {
    getRecipeCacheKey(recipeId: string): string {
        return `recipe:${recipeId}`;
    }

    getRecipeViewCountCacheKey(recipeId: string): string {
        return `recipe:${recipeId}:views`;
    }

    getViewCountCacheKeyPattern(): string {
        return 'recipe:*:views';
    }

    getIdFromViewCountCacheKey(key: string): string | null {
        const match = key.match(/^recipe:(.+):views$/);
        return match ? match[1] : null;
    }

    getTrendingRecipesCacheKey(): string {
        return 'recipes:trending';
    }

    getRateLimitCacheKey(ip: string, path?: string): string {
        return `rate_limit:${ip}` + (path ? `:${path}` : '');
    }

    getTrendingRecipesLockKey(): string {
        return 'lock:trending';
    }
}

const cacheKeys = new CacheKeys();
export default cacheKeys;