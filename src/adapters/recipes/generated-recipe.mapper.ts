import type { GeneratedRecipe } from "@/schemas/recipe-generation";
import type { Recipe } from "@/types/recipe";

export function mapGeneratedRecipe(recipe: GeneratedRecipe, id: string): Recipe {
    return {
        id,
        title: recipe.title,
        servings: recipe.servings,
        readyInMinutes: recipe.preparationTime + recipe.cookingTime,
        ingredients: recipe.ingredients.map(({ name, quantity, unit }) => ({
            name,
            amount: quantity,
            unit,
        })),
        steps: recipe.instructions.map((instruction, index) => ({
            number: index + 1,
            instruction,
            ingredients: [],
        })),
    };
}