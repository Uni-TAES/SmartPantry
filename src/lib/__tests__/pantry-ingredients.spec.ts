import { describe, expect, it } from "vitest";
import type { Product } from "@/schemas/product";
import {
  getPantryIngredients,
  hasIngredient,
  isInPantry,
  mergeRecipeResults,
  findExpiringIngredients,
  rankByExpiringIngredients,
  splitIngredientsByPantry,
  toShoppingItems,
  withSearchPantryMatch,
} from "../pantry-ingredients";

function product(name: string): Product {
  return {
    id: crypto.randomUUID(),
    name,
    storage: "Pantry",
    quantity: "1",
    measurementUnit: "unit",
    expirationDate: null,
  };
}

describe("getPantryIngredients", () => {
  it("returns the names of the products in the pantry", () => {
    expect(getPantryIngredients([product("Rice"), product("Tomato")])).toEqual([
      "Rice",
      "Tomato",
    ]);
  });

  it("removes duplicated names ignoring case and extra spaces", () => {
    expect(
      getPantryIngredients([product("Milk"), product(" milk "), product("MILK")]),
    ).toEqual(["Milk"]);
  });

  it("returns an empty list when the pantry is empty", () => {
    expect(getPantryIngredients([])).toEqual([]);
  });
});

describe("isInPantry", () => {
  it("matches names ignoring case and singular/plural forms", () => {
    expect(isInPantry("eggs", ["Egg"])).toBe(true);
    expect(isInPantry("Milk", ["whole milk"])).toBe(true);
    expect(isInPantry("whole milk", ["Milk"])).toBe(true);
  });

  it("matches whole words only", () => {
    expect(isInPantry("eggplant", ["Egg"])).toBe(false);
    expect(isInPantry("peanut butter", ["Peanut"])).toBe(true);
    expect(isInPantry("large eggs", ["Egg"])).toBe(true);
    expect(isInPantry("tomatoes", ["Tomato"])).toBe(true);
  });

  it("returns false when the ingredient is not in the pantry", () => {
    expect(isInPantry("flour", ["Egg", "Milk"])).toBe(false);
    expect(isInPantry("flour", [])).toBe(false);
  });

  it("ignores empty names", () => {
    expect(isInPantry("", ["Egg"])).toBe(false);
    expect(isInPantry("egg", ["  "])).toBe(false);
  });
});

describe("splitIngredientsByPantry", () => {
  it("splits the recipe ingredients into in-pantry and missing", () => {
    expect(
      splitIngredientsByPantry(
        [{ name: "eggs" }, { name: "brown sugar" }, { name: "milk" }, { name: "vanilla" }],
        ["Egg", "Milk"],
      ),
    ).toEqual({
      inPantry: [{ name: "eggs" }, { name: "milk" }],
      missing: [{ name: "brown sugar" }, { name: "vanilla" }],
    });
  });
});

describe("splitIngredientsByPantry with Spoonacular's match", () => {
  it("uses Spoonacular's match and the name comparison", () => {
    expect(
      splitIngredientsByPantry(
        [
          { name: "eggplant", inPantry: false },
          { name: "huevos", inPantry: true },
          { name: "milk" },
        ],
        ["Egg", "Milk"],
      ),
    ).toEqual({
      inPantry: [{ name: "huevos", inPantry: true }, { name: "milk" }],
      missing: [{ name: "eggplant", inPantry: false }],
    });
  });
});

describe("hasIngredient", () => {
  it("trusts Spoonacular when it says the user has the ingredient", () => {
    expect(hasIngredient({ name: "huevos", inPantry: true }, ["Egg"])).toBe(true);
  });

  it("catches ingredients Spoonacular did not match to the pantry product", () => {
    expect(hasIngredient({ name: "boned chicken", inPantry: false }, ["Chicken"])).toBe(true);
    expect(hasIngredient({ name: "whole chicken", inPantry: false }, ["Chicken"])).toBe(true);
    expect(hasIngredient({ name: "chicken breasts", inPantry: false }, ["Chicken"])).toBe(true);
    expect(hasIngredient({ name: "whole milk", inPantry: false }, ["Milk"])).toBe(true);
  });

  it("does not count a derived product as the pantry product", () => {
    expect(hasIngredient({ name: "chicken broth", inPantry: false }, ["Chicken"])).toBe(false);
    expect(hasIngredient({ name: "cream of chicken", inPantry: false }, ["Chicken"])).toBe(false);
    expect(hasIngredient({ name: "coconut milk", inPantry: false }, ["Milk"])).toBe(false);
    expect(hasIngredient({ name: "garlic powder", inPantry: false }, ["Garlic"])).toBe(false);
    expect(hasIngredient({ name: "peanut butter", inPantry: false }, ["Peanut"])).toBe(false);
  });

  it("counts a derived product when the pantry product is that product", () => {
    expect(hasIngredient({ name: "chicken broth", inPantry: false }, ["Chicken broth"])).toBe(true);
    expect(hasIngredient({ name: "coconut milk" }, ["Coconut milk"])).toBe(true);
  });

  it("still keeps different ingredients apart", () => {
    expect(hasIngredient({ name: "eggplant", inPantry: false }, ["Egg"])).toBe(false);
    expect(hasIngredient({ name: "flour" }, ["Egg", "Milk"])).toBe(false);
  });
});

describe("withSearchPantryMatch", () => {
  it("copies the search match by ingredient id, then by name", () => {
    expect(
      withSearchPantryMatch(
        [
          { id: 1, name: "large eggs" },
          { name: "Sugar" },
          { id: 3, name: "salt" },
        ],
        [
          { id: 1, name: "eggs", inPantry: true },
          { name: "sugar", inPantry: false },
        ],
      ),
    ).toEqual([
      { id: 1, name: "large eggs", inPantry: true },
      { name: "Sugar", inPantry: false },
      { id: 3, name: "salt" },
    ]);
  });
});

describe("toShoppingItems (US55)", () => {
  it("keeps the recipe name, quantity and unit", () => {
    expect(
      toShoppingItems([
        { name: "brown sugar", amount: 0.5, unit: "cup" },
        { name: "vanilla", amount: 0.333333, unit: "teaspoon" },
      ]),
    ).toEqual([
      { name: "brown sugar", quantity: 0.5, unit: "cup" },
      { name: "vanilla", quantity: 0.33, unit: "teaspoon" },
    ]);
  });

  it("leaves the quantity empty when the recipe has none", () => {
    expect(toShoppingItems([{ name: "salt", unit: "pinch" }])).toEqual([
      { name: "salt", quantity: null, unit: "" },
    ]);
    expect(toShoppingItems([{ name: "salt", amount: 0, unit: "" }])).toEqual([
      { name: "salt", quantity: null, unit: "" },
    ]);
  });

  it("drops units the shopping list does not accept", () => {
    expect(toShoppingItems([{ name: "flour", amount: 2, unit: "2x" }])).toEqual([
      { name: "flour", quantity: 2, unit: "" },
    ]);
  });
});

describe("findExpiringIngredients (US23)", () => {
  it("returns the ingredients that match an expiring pantry product", () => {
    expect(
      findExpiringIngredients(
        [{ name: "large eggs" }, { name: "milk" }, { name: "rice" }],
        ["Egg", "Milk"],
      ),
    ).toEqual([{ name: "large eggs" }, { name: "milk" }]);
  });

  it("returns nothing when no pantry product is expiring", () => {
    expect(findExpiringIngredients([{ name: "milk" }], [])).toEqual([]);
  });
});

describe("rankByExpiringIngredients (US23)", () => {
  it("puts recipes with more expiring ingredients first and keeps the rest in order", () => {
    const recipes = [
      { id: "a", expiring: [] },
      { id: "b", expiring: ["milk"] },
      { id: "c", expiring: [] },
      { id: "d", expiring: ["milk", "egg"] },
    ];

    expect(rankByExpiringIngredients(recipes).map((recipe) => recipe.id)).toEqual([
      "d",
      "b",
      "a",
      "c",
    ]);
  });
});

describe("mergeRecipeResults (US23)", () => {
  it("keeps the first list first, skips repeated recipes and applies the limit", () => {
    const recipe = (id: string) => ({ id });

    expect(
      mergeRecipeResults([recipe("a"), recipe("b")], [recipe("b"), recipe("c"), recipe("d")], 3),
    ).toEqual([recipe("a"), recipe("b"), recipe("c")]);
  });
});
