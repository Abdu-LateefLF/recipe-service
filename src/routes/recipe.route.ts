import { Router } from "express";
import recipeController from "../controllers/recipe.controller.js";

const router = Router();

router.get("/trending", recipeController.getTrendingRecipes);

router.get("/:id", recipeController.getRecipe);

router.put("/:id", recipeController.updateRecipe);

export default router;