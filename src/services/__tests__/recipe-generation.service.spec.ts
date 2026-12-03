import { afterEach, expect, it, vi } from "vitest";
import type { RecipeGenerationRequest } from "@/schemas/recipe-generation";
import {
    generateRecipe,
    RecipeGenerationError,
} from "../recipe-generation.service";

const request: RecipeGenerationRequest = {
    ingredients: ["Rice"],
    servings: 2,
    dietaryLifestyle: "None",
    allergies: [],
    excludedIngredients: [],
};

const recipe = {
    title: "Lemon rice",
    servings: 2,
    preparationTime: 5,
    cookingTime: 15,
    ingredients: [{ name: "Rice", quantity: 150, unit: "g" }],
    instructions: ["Cook the rice."],
};

afterEach(() => {
    vi.unstubAllGlobals();
});

it("normalizes the recipe returned by the current endpoint", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(Response.json(recipe)));

    await expect(generateRecipe(request)).resolves.toEqual({
        status: "generated",
        recipe,
    });
});

it("returns an explicit no-recipe result", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(
        Response.json({ status: "no_recipe" }),
    ));

    await expect(generateRecipe(request)).resolves.toEqual({
        status: "no_recipe",
    });
});

it("preserves the HTTP status when generation times out", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(
        Response.json({ error: "Recipe generation timed out." }, { status: 504 }),
    ));

    const result = generateRecipe(request);

    await expect(result).rejects.toBeInstanceOf(RecipeGenerationError);
    await expect(result).rejects.toMatchObject({ status: 504 });
});

it("rejects an incomplete recipe returned with HTTP 200", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(
        Response.json({ title: "Incomplete recipe" }),
    ));

    await expect(generateRecipe(request)).rejects.toMatchObject({
        name: "ZodError",
    });
});