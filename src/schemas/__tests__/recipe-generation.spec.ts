import { expect, it } from "vitest";
import { recipeGenerationResultSchema } from "../recipe-generation";

it("accepts an explicit no-recipe result", () => {
    expect(recipeGenerationResultSchema.parse({ status: "no_recipe" })).toEqual({
        status: "no_recipe",
    });
});

it("requires a complete recipe when generation succeeds", () => {
    expect(recipeGenerationResultSchema.safeParse({
        status: "generated",
        recipe: { title: "Lemon rice" },
    }).success).toBe(false);
});

it("rejects a response without a generation status", () => {
    expect(recipeGenerationResultSchema.safeParse({}).success).toBe(false);
});