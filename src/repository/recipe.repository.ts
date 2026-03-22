import pool from "../config/db.js";
import { Recipe, RecipeSummary } from "../schemas/recipe.schema.js";

class RecipeRepository {
    async getTrendingRecipes(): Promise<RecipeSummary[]> {
        const result = await pool.query<RecipeSummary>(`
            SELECT id, title, view_count FROM recipes
            ORDER BY view_count DESC
            LIMIT 10
        `);

        const recipes = result.rows;
        return recipes;
    }

    async get(id: string) {
        const result = await pool.query<Recipe>('SELECT * FROM recipes WHERE id = $1', [id]);
        const recipe = result.rows[0];
        return recipe;
    }

    async update(id: string, recipe: Partial<Recipe>): Promise<Recipe> {
        const queryParts: string[] = [];
        const values: (Recipe[keyof Recipe] | undefined)[] = [];
        let index = 1;    
        
        Object.keys(recipe).forEach(key => {
            queryParts.push(`${key} = $${index}`);
            values.push(recipe[key as keyof Recipe]);
            index++;
        });

        if (queryParts.length === 0) {
            throw new Error('No fields to update');
        }

        const result = await pool.query(
            `UPDATE recipes SET ${queryParts.join(', ')} WHERE id = $${index} RETURNING *`,
            [...values, id]
        );

        if (result.rowCount === 0) {
            throw new Error('Recipe not found');
        }

        return result.rows[0];
    }

    async incrementViewCount(id: string, incrementBy: number): Promise<void> {
        await pool.query('UPDATE recipes SET view_count = view_count + $1 WHERE id = $2', [incrementBy, id]);
    }
}

const recipeRepository = new RecipeRepository();
export default recipeRepository;