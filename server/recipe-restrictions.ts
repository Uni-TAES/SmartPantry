import type {
    GeneratedRecipe,
    RecipeGenerationRequest,
} from "../src/schemas/recipe-generation.ts";

function normalizeWords(value: string) {
    return value
        .normalize("NFD")
        .replace(/\p{M}/gu, "")
        .toLowerCase()
        .replace(/[^\p{L}\p{N}]+/gu, " ")
        .trim();
}

export function hasExplicitIngredientConflict(
    recipe: GeneratedRecipe,
    input: RecipeGenerationRequest,
) {
    const restrictions = [...input.allergies, ...input.excludedIngredients]
        .map(normalizeWords)
        .filter(Boolean);

    return recipe.ingredients.some(({ name }) => {
        const ingredient = ` ${normalizeWords(name)} `;

        return restrictions.some((restriction) =>
            ingredient.includes(` ${restriction} `),
        );
    });
}