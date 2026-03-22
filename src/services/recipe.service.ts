import recipeRepository from "../repository/recipe.repository.js";
import { Recipe, RecipeSummary } from "../schemas/recipe.schema.js";
import cacheClient from "../cache/cacheClient.js";
import cacheKeys from "../cache/cacheKeys.js";
import logger from "../utils/logger.js";

class RecipeService {
    async getTrendingRecipes(): Promise<RecipeSummary[]> {
        const trendingRecipesKey = cacheKeys.getTrendingRecipesCacheKey();
        let trendingRecipes = await cacheClient.zRangeJson<RecipeSummary>(trendingRecipesKey, 0, -1, true);
        if (trendingRecipes) {
            logger.info('Cache hit for trending recipes');
            return trendingRecipes;
        }

        logger.info('Cache miss for trending recipes, fetching from database');

        trendingRecipes = await recipeRepository.getTrendingRecipes();

        // Cache the trending recipes
        if (trendingRecipes.length > 0) {
            await cacheClient.zAdd(trendingRecipesKey, trendingRecipes.map(recipe => ({
                score: recipe.view_count,
                value: JSON.stringify(recipe)
            })), 30);
        }

        return trendingRecipes;
    }

    async getRecipe(id: string): Promise<Recipe> {
        // Try to get recipe from cache first
        let recipeKey = cacheKeys.getRecipeCacheKey(id);
        let recipe = await cacheClient.getJson<Recipe>(recipeKey);

        if (recipe) {
            logger.info({ id }, 'Cache hit for recipe');
        } else {
            // If not in cache, get from database
            logger.info({ id }, 'Cache miss for recipe, fetching from database');

            recipe = await recipeRepository.get(id);
            if (!recipe) {
                throw new Error('Recipe not found');
            }

            // Save recipe to cache for future requests
            await cacheClient.set(recipeKey, JSON.stringify(recipe), 15 *60);
        }

        // Update view count in cache
        const viewCountKey = cacheKeys.getRecipeViewCountCacheKey(id);
        const newViewCount = await cacheClient.incr(viewCountKey);
        logger.info({ id, viewCount: newViewCount }, 'Updated view count for recipe');

        return recipe;
    }

    async updateRecipe(id: string, recipe: Partial<Recipe>, writeThrough?: boolean): Promise<void> {
        const updatedRecipe = await recipeRepository.update(id, recipe);

        const lockKey = cacheKeys.getTrendingRecipesLockKey();

        const lockAcquired = await cacheClient.set(lockKey, 'locked', 10, true);
        if (!lockAcquired) {
            logger.warn({ id }, 'Could not acquire lock for updating trending recipes cache, skipping cache update');
            return;
        }

        const recipeKey = cacheKeys.getRecipeCacheKey(id);

        if (writeThrough) {
            // Update cache with new recipe data
            await cacheClient.set(recipeKey, JSON.stringify(updatedRecipe), 15 * 60);
            logger.info({ id }, 'Cache updated for recipe due to write-through update');
        }
        else { 
            // Invalidate cache for this recipe
            await cacheClient.del(recipeKey);
            logger.info({ id }, 'Cache invalidated for recipe due to update');
        }
    }
}

const recipeService = new RecipeService();
export default recipeService;