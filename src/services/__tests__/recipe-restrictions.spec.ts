import { afterEach, expect, it, vi } from "vitest";
import { generateGeminiRecipe } from "../gemini-recipe.ts";
import { hasExplicitIngredientConflict } from "../recipe-restrictions.ts";

afterEach(() => {
    vi.unstubAllGlobals();
});

it.each([
    { field: "excludedIngredients", restriction: "peanut", ingredient: "Peanut butter" },
    { field: "allergies", restriction: "Peanuts", ingredient: "Peanut butter" },
    { field: "excludedIngredients", restriction: "Peanuts", ingredient: "Peanut butter" },
    { field: "allergies", restriction: "peanut", ingredient: "Roasted peanuts" },
    { field: "excludedIngredients", restriction: "Onions", ingredient: "Red onion" },
    { field: "allergies", restriction: "TREE NUTS", ingredient: "Tree nut butter" },
] as const)("rejects $ingredient for $field containing $restriction", async ({ field, restriction, ingredient }) => {
    const recipe = {
        title: "Test recipe",
        servings: 2,
        preparationTime: 5,
        cookingTime: 10,
        ingredients: [{ name: ingredient, quantity: 1, unit: "tbsp" }],
        instructions: ["Mix the ingredients."],
    };

    vi.stubGlobal("fetch", vi.fn(async () => Response.json({
        candidates: [{
            content: { parts: [{ text: JSON.stringify({ status: "generated", recipe }) }] },
        }],
    })));

    await expect(generateGeminiRecipe({
        ingredients: ["rice"],
        servings: 2,
        dietaryLifestyle: "None",
        allergies: [],
        excludedIngredients: [],
        [field]: [restriction],
    }, "fake-test-key")).rejects.toThrow("Generated recipe conflicts with the active profile.");
});

it.each([
    ["Eggs", "Eggplant"],
    ["Nuts", "Nutmeg"],
    ["Rice", "Licorice"],
    ["Peanuts", "Peanutty seasoning"],
    ["Asparagus", "Asparagu"],
    ["Molasses", "Molasse"],
    ["Tree nuts", "Tree tomato with nutmeg"],
])("does not confuse %s with %s", (restriction, ingredient) => {
    expect(hasExplicitIngredientConflict({
        title: "Test recipe",
        servings: 2,
        preparationTime: 5,
        cookingTime: 10,
        ingredients: [{ name: ingredient, quantity: 1, unit: "g" }],
        instructions: ["Mix."],
    }, {
        ingredients: ["rice"],
        servings: 2,
        dietaryLifestyle: "None",
        allergies: [restriction],
        excludedIngredients: [],
    })).toBe(false);
});

it("returns no_recipe when Gemini explicitly reports no viable recipe", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(Response.json({
        candidates: [{
            content: {
                parts: [{
                    text: JSON.stringify({ status: "no_recipe", recipe: null }),
                }],
            },
        }],
    })));

    await expect(generateGeminiRecipe({
        ingredients: ["rice"],
        servings: 2,
        dietaryLifestyle: "Vegan",
        allergies: [],
        excludedIngredients: ["rice"],
    }, "fake-test-key")).resolves.toEqual({ status: "no_recipe" });
});