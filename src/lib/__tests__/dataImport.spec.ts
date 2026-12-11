import { describe, expect, it } from "vitest";
import { buildExport } from "@/lib/dataExport";
import { parseImportFile } from "@/lib/dataImport";

const sources = {
  profiles: [{
    id: "p1", name: "Home", servingCount: 2, dietaryLifestyle: "None",
    allergies: [], noAllergies: true, excludedIngredients: [], noExcludedIngredients: true,
    isDefault: true, createdAt: "2026-12-01T10:00:00.000Z", updatedAt: "2026-12-01T10:00:00.000Z",
  }],
  activeProfileId: "p1",
  products: [{
    id: "x", name: "Milk", storage: "Fridge", quantity: "1", measurementUnit: "L",
    expirationDate: new Date("2026-12-10"),
  }],
  categories: [{ id: "storage-fridge", name: "Fridge" }],
  shoppingItems: [{ id: "s1", name: "Oat milk", quantity: 2, unit: "cartons", checked: false }],
  recipeBook: {
    recipes: [{ id: "r1", title: "Pesto pasta", ingredients: [{ name: "pasta" }], preparationCount: 1 }],
    collections: [{ id: "c1", name: "Dinners", recipeIds: ["r1"] }],
  },
};

type ExportFile = ReturnType<typeof buildExport>;

function fileWith(edit: (file: ExportFile) => void = () => {}) {
  const file = JSON.parse(JSON.stringify(buildExport(sources))) as ExportFile;
  edit(file);
  return JSON.stringify(file);
}

function errorOf(text: string) {
  const result = parseImportFile(text);
  return result.ok ? "" : result.error;
}

describe("parseImportFile", () => {
  it("accepts a file created by the export and restores the dates", () => {
    const result = parseImportFile(fileWith());

    if (!result.ok) throw new Error(result.error);
    expect(result.data.pantry.products[0]?.expirationDate).toEqual(new Date("2026-12-10"));
    expect(result.data.recipeBook.collections).toHaveLength(1);
  });

  it("rejects text that is not JSON", () => {
    expect(errorOf("not json {")).toBe("The file is not valid JSON.");
  });

  it("rejects JSON that is not a SmartPantry export", () => {
    expect(errorOf(JSON.stringify({ hello: "world" }))).toBe("This file is not a SmartPantry export.");
    expect(errorOf(fileWith((f) => { (f as { schema: string }).schema = "other"; })))
      .toBe("This file is not a SmartPantry export.");
  });

  it("rejects a file created by a newer version", () => {
    expect(errorOf(fileWith((f) => { f.version = 2; }))).toMatch(/newer version/i);
  });

  it("rejects a file with a missing section", () => {
    const text = fileWith((f) => { delete (f.data as Partial<ExportFile["data"]>).pantry; });

    expect(errorOf(text)).toContain("data.pantry");
  });

  it("rejects an invalid product and says where it is", () => {
    const text = fileWith((f) => { f.data.pantry.products[0]!.name = ""; });

    expect(errorOf(text)).toContain("data.pantry.products.0.name");
  });

  it("rejects an active profile that is not in the file", () => {
    const text = fileWith((f) => { f.data.profiles.activeProfileId = "ghost"; });

    expect(errorOf(text)).toMatch(/active profile/i);
  });

  it("rejects a collection that points to a missing recipe", () => {
    const text = fileWith((f) => { f.data.recipeBook.collections[0]!.recipeIds = ["ghost"]; });

    expect(errorOf(text)).toMatch(/collection "Dinners"/i);
  });
});