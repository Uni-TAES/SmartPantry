import { describe, expect, it } from "vitest";
import { buildOverwrite, mergeImport } from "@/lib/dataImportApply";
import { importedData, profile } from "@/lib/__tests__/importFixture";

describe("buildOverwrite", () => {
  it("returns the content of the file", () => {
    const imported = importedData();

    expect(buildOverwrite(imported)).toEqual({ ok: true, data: imported });
  });

  it("keeps the active profile of the file", () => {
    const result = buildOverwrite(importedData());

    expect(result.ok && result.data.profiles.activeProfileId).toBe("p1");
  });

  it("activates the default profile when the file has no active profile", () => {
    const imported = importedData((file) => {
      file.data.profiles.items = [{ ...profile, id: "p2", isDefault: false }, profile];
      file.data.profiles.activeProfileId = null;
    });
    const result = buildOverwrite(imported);

    expect(result.ok && result.data.profiles.activeProfileId).toBe("p1");
  });

  it("activates the first profile when none is the default", () => {
    const imported = importedData((file) => {
      file.data.profiles.items = [
        { ...profile, id: "p2", isDefault: false },
        { ...profile, id: "p3", isDefault: false },
      ];
      file.data.profiles.activeProfileId = null;
    });
    const result = buildOverwrite(imported);

    expect(result.ok && result.data.profiles.activeProfileId).toBe("p2");
  });

  it("refuses a file without profiles", () => {
    const imported = importedData((file) => {
      file.data.profiles.items = [];
      file.data.profiles.activeProfileId = null;
    });
    const result = buildOverwrite(imported);

    expect(result.ok).toBe(false);
    expect(!result.ok && result.error).toMatch(/no profiles/i);
  });
});

// US62
const emptyApp = () =>
  importedData((file) => {
    file.data.pantry.products = [];
    file.data.pantry.categories = [];
    file.data.shoppingList.items = [];
    file.data.recipeBook.recipes = [];
    file.data.recipeBook.collections = [];
  });

describe("mergeImport", () => {
  it("adds the items that are not in the app", () => {
    const { data, summary } = mergeImport(emptyApp(), importedData(), "keep-existing");

    expect(data.pantry.products).toHaveLength(1);
    expect(data.pantry.categories).toHaveLength(1);
    expect(data.shoppingList.items).toHaveLength(1);
    expect(data.recipeBook.recipes).toHaveLength(1);
    expect(data.recipeBook.collections).toHaveLength(1);
    expect(summary.products).toEqual({ added: 1, skipped: 0, updated: 0 });
    expect(summary.profiles).toEqual({ added: 0, skipped: 1, updated: 0 });
  });

  it("does not duplicate items that already exist", () => {
    const { data, summary } = mergeImport(importedData(), importedData(), "keep-existing");

    expect(data.profiles.items).toHaveLength(1);
    expect(data.pantry.products).toHaveLength(1);
    expect(data.pantry.categories).toHaveLength(1);
    expect(data.shoppingList.items).toHaveLength(1);
    expect(data.recipeBook.recipes).toHaveLength(1);
    expect(data.recipeBook.collections).toHaveLength(1);
    expect(summary.products).toEqual({ added: 0, skipped: 1, updated: 0 });
    expect(summary.collections).toEqual({ added: 0, skipped: 1, updated: 0 });
  });

  it("recognises the same product regardless of letter case and spaces", () => {
    const imported = importedData((file) => {
      file.data.pantry.products[0]!.name = "  milk ";
      file.data.pantry.products[0]!.storage = "FRIDGE";
    });
    const { data } = mergeImport(importedData(), imported, "keep-existing");

    expect(data.pantry.products).toHaveLength(1);
  });

  it("keeps the existing item when the user chooses to keep it", () => {
    const imported = importedData((file) => {
      file.data.pantry.products[0]!.quantity = "5";
    });
    const { data, summary } = mergeImport(importedData(), imported, "keep-existing");

    expect(data.pantry.products[0]?.quantity).toBe("1");
    expect(summary.products).toEqual({ added: 0, skipped: 1, updated: 0 });
  });

  it("replaces the existing item when the user chooses the imported one", () => {
    const imported = importedData((file) => {
      file.data.pantry.products[0]!.id = "from-file";
      file.data.pantry.products[0]!.quantity = "5";
    });
    const { data, summary } = mergeImport(importedData(), imported, "use-imported");

    expect(data.pantry.products).toHaveLength(1);
    expect(data.pantry.products[0]?.quantity).toBe("5");
    expect(data.pantry.products[0]?.id).toBe("x");
    expect(summary.products).toEqual({ added: 0, skipped: 0, updated: 1 });
  });

  it("does not count an identical item as updated", () => {
    const { summary } = mergeImport(importedData(), importedData(), "use-imported");

    expect(summary.products).toEqual({ added: 0, skipped: 1, updated: 0 });
    expect(summary.profiles).toEqual({ added: 0, skipped: 1, updated: 0 });
  });

  it("keeps two batches of the same product with different expiration dates", () => {
    const imported = importedData((file) => {
      file.data.pantry.products[0]!.id = "from-file";
      file.data.pantry.products[0]!.expirationDate = new Date("2026-12-20");
    });
    const { data, summary } = mergeImport(importedData(), imported, "keep-existing");

    expect(data.pantry.products).toHaveLength(2);
    expect(summary.products).toEqual({ added: 1, skipped: 0, updated: 0 });
  });

  it("points imported products to the category that already exists", () => {
    const current = importedData((file) => {
      file.data.pantry.products = [];
      file.data.pantry.categories = [{ id: "cat-local", name: "Fridge" }];
    });
    const imported = importedData((file) => {
      file.data.pantry.categories = [{ id: "cat-remote", name: "fridge" }];
      file.data.pantry.products = [{
        id: "y", name: "Eggs", storage: "Fridge", quantity: "6", measurementUnit: "unit",
        expirationDate: null, categoryId: "cat-remote",
      }];
    });
    const { data } = mergeImport(current, imported, "keep-existing");

    expect(data.pantry.categories).toHaveLength(1);
    expect(data.pantry.products[0]?.categoryId).toBe("cat-local");
  });

  it("adds the recipes of a collection that already exists", () => {
    const imported = importedData((file) => {
      file.data.recipeBook.recipes = [
        ...file.data.recipeBook.recipes,
        { id: "r2", title: "Soup", ingredients: [{ name: "water" }], preparationCount: 0 },
      ];
      file.data.recipeBook.collections = [{ id: "c9", name: "dinners", recipeIds: ["r1", "r2"] }];
    });
    const { data, summary } = mergeImport(importedData(), imported, "keep-existing");

    expect(data.recipeBook.collections).toHaveLength(1);
    expect(data.recipeBook.collections[0]?.recipeIds).toEqual(["r1", "r2"]);
    expect(summary.collections).toEqual({ added: 0, skipped: 0, updated: 1 });
    expect(summary.recipes).toEqual({ added: 1, skipped: 1, updated: 0 });
  });

  it("keeps the active profile of the app and adds the other profiles", () => {
    const imported = importedData((file) => {
      file.data.profiles.items = [{ ...profile, id: "p2", name: "Other" }];
      file.data.profiles.activeProfileId = "p2";
    });
    const { data, summary } = mergeImport(importedData(), imported, "keep-existing");

    expect(data.profiles.activeProfileId).toBe("p1");
    expect(data.profiles.items.map((item) => item.id)).toEqual(["p1", "p2"]);
    expect(summary.profiles).toEqual({ added: 1, skipped: 0, updated: 0 });
  });

  it("does not change the data it receives", () => {
    const current = importedData();
    const before = JSON.stringify(current);

    mergeImport(current, importedData((file) => { file.data.pantry.products[0]!.quantity = "9"; }), "use-imported");

    expect(JSON.stringify(current)).toBe(before);
  });
});
