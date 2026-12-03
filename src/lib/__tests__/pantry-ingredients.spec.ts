import { describe, expect, it } from "vitest";
import type { Product } from "@/schemas/product";
import {
  getPantryIngredients,
  isInPantry,
  splitIngredientsByPantry,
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
    ).toEqual({ inPantry: ["eggs", "milk"], missing: ["brown sugar", "vanilla"] });
  });
});

describe("splitIngredientsByPantry with Spoonacular's match", () => {
  it("uses inPantry when it is set and the name comparison otherwise", () => {
    expect(
      splitIngredientsByPantry(
        [
          { name: "eggplant", inPantry: false },
          { name: "huevos", inPantry: true },
          { name: "milk" },
        ],
        ["Egg", "Milk"],
      ),
    ).toEqual({ inPantry: ["huevos", "milk"], missing: ["eggplant"] });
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
