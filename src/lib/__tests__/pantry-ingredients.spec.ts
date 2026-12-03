import { describe, expect, it } from "vitest";
import type { Product } from "@/schemas/product";
import {
  getPantryIngredients,
  isInPantry,
  splitIngredientsByPantry,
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
