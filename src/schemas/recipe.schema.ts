export interface Recipe {
    id: string;
    title: string;
    ingredients: string;
    instructions: string;
    view_count: number;
    last_updated: Date;
}

export type RecipeSummary = Pick<Recipe, 'id' | 'title' | 'view_count'>;