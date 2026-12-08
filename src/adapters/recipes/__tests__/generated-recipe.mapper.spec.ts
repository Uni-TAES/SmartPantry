import { expect, it } from "vitest";
import { mapGeneratedRecipe } from "../generated-recipe.mapper";

it("maps a generated recipe to the recipe book format", () => {
    const result = mapGeneratedRecipe({
        title: "Lemon rice",
        servings: 2,
        preparationTime: 5,
        cookingTime: 15,
        ingredients: [{ name: "Rice", quantity: 150, unit: "g" }],
        instructions: ["Rinse the rice.", "Cook the rice with lemon."],
    }, "generated-test-recipe");

    expect(result).toEqual({
        id: "generated-test-recipe",
        title: "Lemon rice",
        servings: 2,
        readyInMinutes: 20,
        ingredients: [{ name: "Rice", amount: 150, unit: "g" }],
        steps: [
            { number: 1, instruction: "Rinse the rice.", ingredients: [] },
            { number: 2, instruction: "Cook the rice with lemon.", ingredients: [] },
        ],
    });
});