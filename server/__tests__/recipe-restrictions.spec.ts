import { afterEach, expect, it, vi } from "vitest";
import { generateGeminiRecipe } from "../gemini-recipe.ts";

afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
});

it("rejects an excluded ingredient even when the serving count matches", async () => {
    vi.stubEnv("GEMINI_API_KEY", "fake-test-key");

    const recipe = {
        title: "Test recipe",
        servings: 2,
        preparationTime: 5,
        cookingTime: 10,
        ingredients: [{ name: "Peanut butter", quantity: 1, unit: "tbsp" }],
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
        excludedIngredients: ["peanut"],
    })).rejects.toThrow("Generated recipe conflicts with the active profile.");
});

it("returns no_recipe when Gemini explicitly reports no viable recipe", async () => {
    vi.stubEnv("GEMINI_API_KEY", "fake-test-key");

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
    })).resolves.toEqual({ status: "no_recipe" });
});