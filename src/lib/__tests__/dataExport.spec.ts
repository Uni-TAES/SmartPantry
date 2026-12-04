import { describe, expect, it } from "vitest";
import { buildExport, exportFileName, EXPORT_SCHEMA, EXPORT_VERSION } from "@/lib/dataExport";

const sources = {
  profiles: [{ id: "p1", name: "Home" }] as never,
  activeProfileId: "p1",
  products: [{ id: "x", name: "Milk", expirationDate: new Date("2026-12-10") }] as never,
  categories: [{ id: "storage-fridge", name: "Fridge" }],
  shoppingItems: [{ id: "s1", name: "Oat milk", quantity: 2, unit: "cartons", checked: false }],
    recipeBook: {
    recipes: [{ id: "r1", title: "Pesto pasta", preparationCount: 2 }] as never,
    collections: [{ id: "c1", name: "Dinners", recipeIds: ["r1"] }],
  },
};

describe("buildExport", () => {
  const now = new Date("2026-12-03T10:00:00Z");

  it("identifies the schema and version", () => {
    const result = buildExport(sources, now);
    expect(result.schema).toBe(EXPORT_SCHEMA);
    expect(result.version).toBe(EXPORT_VERSION);
    expect(result.exportedAt).toBe("2026-12-03T10:00:00.000Z");
  });

  it("includes profiles, pantry stock, categories and shopping lists", () => {
    const { data } = buildExport(sources, now);
    expect(data.profiles.activeProfileId).toBe("p1");
    expect(data.pantry.products).toHaveLength(1);
    expect(data.pantry.categories).toHaveLength(1);
    expect(data.shoppingList.items).toHaveLength(1);
  });

  it("produces valid JSON that survives a round trip", () => {
    const parsed = JSON.parse(JSON.stringify(buildExport(sources, now)));
    expect(parsed.data.pantry.products[0].expirationDate).toBe("2026-12-10T00:00:00.000Z");
  });

  it("names the file with the export date", () => {
    expect(exportFileName(now)).toBe("smartpantry-export-2026-12-03.json");
  });
  
  it("includes the recipe book with its collections", () => {
    const { data } = buildExport(sources, now);

    expect(data.recipeBook.recipes).toHaveLength(1);
    expect(data.recipeBook.collections[0]?.recipeIds).toEqual(["r1"]);
  });
});