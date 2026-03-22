import { Request, Response } from "express";
import recipeService from "../services/recipe.service.js";
import { Recipe } from "../schemas/recipe.schema.js";

class RecipeController {
    async getTrendingRecipes(req: Request, res: Response) {
        try {
            const recipes = await recipeService.getTrendingRecipes();
            res.json(recipes);
        } catch (error: any) {
            res.status(500).json({ error: error.message });
        }
    }

    async getRecipe(req: Request, res: Response) {
        try {
            const { id } = req.params;
            if (!id || typeof id !== 'string') {
                return res.status(400).json({ error: 'Invalid recipe ID' });
            }

            const recipe = await recipeService.getRecipe(id);
            res.json(recipe);
        } catch (error: any) {
            res.status(404).json({ error: error.message });
        }
    }

    async updateRecipe(req: Request, res: Response) {
        try {
            const { id, writeThrough } = req.params;
            if (!id || typeof id !== 'string') {
                return res.status(400).json({ error: 'Invalid recipe ID' });
            }

            const writeThroughFlag = writeThrough === 'true';

            const recipe: Partial<Recipe> = req.body;

            await recipeService.updateRecipe(id, recipe, writeThroughFlag);
            res.json({ message: "Recipe updated successfully" });
        } catch (error: any) {
            res.status(404).json({ error: error.message });
        }
    }
}

const recipeController = new RecipeController();
export default recipeController;