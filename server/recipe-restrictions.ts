import type {
    GeneratedRecipe,
    RecipeGenerationRequest,
} from "../src/schemas/recipe-generation.ts";

function normalizeWord(word: string) {
    // Match regular English plurals in both directions (peanuts/peanut,
    // eggs/egg), without stripping endings such as asparagus or molasses.
    return word.length > 3 && word.endsWith("s") && !/(ss|us|is)$/.test(word) && word !== "molasses"
        ? word.slice(0, -1)
        : word;
}

function normalizeWords(value: string) {
    return value
        .normalize("NFD")
        .replace(/\p{M}/gu, "")
        .toLowerCase()
        .replace(/[^\p{L}\p{N}]+/gu, " ")
        .trim()
        .split(/\s+/)
        .map(normalizeWord)
        .join(" ");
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
