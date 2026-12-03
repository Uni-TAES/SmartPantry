// @vitest-environment node

import { once } from "node:events";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createRecipeServer } from "../create-recipe-server.ts";
import type { generateGeminiRecipe } from "../gemini-recipe.ts";

const generateRecipe = vi.fn<typeof generateGeminiRecipe>();

const validRequest = {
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

let server: ReturnType<typeof createRecipeServer>;
let endpoint: string;

beforeEach(async () => {
    generateRecipe.mockReset();
    server = createRecipeServer(generateRecipe);

    const listening = once(server, "listening");
    server.listen(0, "127.0.0.1");
    await listening;

    const address = server.address();
    if (!address || typeof address === "string") {
        throw new Error("Could not determine the test server port.");
    }

    endpoint = `http://127.0.0.1:${address.port}/api/recipes/generate`;
});

afterEach(async () => {
    if (!server?.listening) return;

    await new Promise<void>((resolve, reject) => {
        server.close((error) => {
            if (error) reject(error);
            else resolve();
        });
    });
});

function postRecipe(body: unknown) {
    return fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
    });
}

const result = { status: "generated" as const, recipe };

it("returns the generated recipe for a valid request", async () => {
    generateRecipe.mockResolvedValueOnce(result);

    const response = await postRecipe(validRequest);

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(result);
    expect(generateRecipe).toHaveBeenCalledExactlyOnceWith(validRequest);
});

it("rejects a request without ingredients before calling Gemini", async () => {
    const response = await postRecipe({ ...validRequest, ingredients: [] });

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
        error: "Invalid recipe generation request.",
    });
    expect(generateRecipe).not.toHaveBeenCalled();
});

it("returns a public error when the generator fails", async () => {
    generateRecipe.mockRejectedValueOnce(new Error("Internal provider message"));

    const response = await postRecipe(validRequest);

    expect(response.status).toBe(502);
    expect(await response.json()).toEqual({
        error: "Could not generate a recipe.",
    });
    expect(generateRecipe).toHaveBeenCalledExactlyOnceWith(validRequest);
});

it("returns a gateway timeout when recipe generation times out", async () => {
    generateRecipe.mockRejectedValueOnce(
        new DOMException("The operation timed out.", "TimeoutError"),
    );

    const response = await postRecipe(validRequest);

    expect(response.status).toBe(504);
    expect(await response.json()).toEqual({
        error: "Recipe generation timed out.",
    });
    expect(generateRecipe).toHaveBeenCalledExactlyOnceWith(validRequest);
});

it("returns a successful no_recipe result when no viable recipe can be made", async () => {
    generateRecipe.mockResolvedValueOnce({ status: "no_recipe" });

    const response = await postRecipe(validRequest);

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ status: "no_recipe" });
    expect(generateRecipe).toHaveBeenCalledExactlyOnceWith(validRequest);
});