import { beforeEach, describe, expect, it } from "vitest";
import { createPinia, setActivePinia } from "pinia";
import { useApplyImport } from "@/composables/useApplyImport";
import { usePantryStore } from "@/stores/pantry";
import { useProfileStore } from "@/stores/profile";
import { useRecipeBookStore } from "@/stores/recipeBook";
import { useShoppingListStore } from "@/stores/shoppingList";
import { importedData, profile } from "@/lib/__tests__/importFixture";

function fillWithCurrentData() {
  useProfileStore().$patch({
    profiles: [{ ...profile, id: "old", name: "Old home" }],
    activeProfileId: "old",
  });
  usePantryStore().$patch({
    products: [{ id: "old-1", name: "Rice", storage: "Pantry", quantity: "1", measurementUnit: "kg", expirationDate: null }],
    categories: [{ id: "old-cat", name: "Old" }],
  });
  useShoppingListStore().$patch({
    items: [{ id: "old-s", name: "Eggs", quantity: 6, unit: "", checked: false }],
  });
  useRecipeBookStore().$patch({
    recipes: [{ id: "old-r", title: "Old recipe", ingredients: [], preparationCount: 0 }],
    collections: [{ id: "old-c", name: "Old", recipeIds: ["old-r"] }],
  });
}

describe("useApplyImport", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    fillWithCurrentData();
  });

  it("replaces profiles, pantry, categories, shopping list and recipe book with the file", () => {
    const imported = importedData();

    expect(useApplyImport().overwrite(imported)).toEqual({ ok: true });
    expect(useProfileStore().profiles).toEqual(imported.profiles.items);
    expect(usePantryStore().products).toEqual(imported.pantry.products);
    expect(usePantryStore().categories).toEqual(imported.pantry.categories);
    expect(useShoppingListStore().items).toEqual(imported.shoppingList.items);
    expect(useRecipeBookStore().recipes).toEqual(imported.recipeBook.recipes);
    expect(useRecipeBookStore().collections).toEqual(imported.recipeBook.collections);
  });

  it("leaves one profile active", () => {
    useApplyImport().overwrite(importedData((file) => { file.data.profiles.activeProfileId = null; }));

    const profiles = useProfileStore();

    expect(profiles.profiles.some((item) => item.id === profiles.activeProfileId)).toBe(true);
  });

  it("keeps the current data when the file has no profiles", () => {
    const result = useApplyImport().overwrite(importedData((file) => {
      file.data.profiles.items = [];
      file.data.profiles.activeProfileId = null;
    }));

    expect(result.ok).toBe(false);
    expect(useProfileStore().profiles.map((item) => item.id)).toEqual(["old"]);
    expect(usePantryStore().products.map((item) => item.id)).toEqual(["old-1"]);
    expect(useShoppingListStore().items.map((item) => item.id)).toEqual(["old-s"]);
    expect(useRecipeBookStore().recipes.map((item) => item.id)).toEqual(["old-r"]);
  });

  // US62
  describe("merge", () => {
    it("adds the data of the file and keeps the data of the app", () => {
      useApplyImport().merge(importedData(), "keep-existing");

      expect(useProfileStore().profiles.map((item) => item.id)).toEqual(["old", "p1"]);
      expect(useProfileStore().activeProfileId).toBe("old");
      expect(usePantryStore().products.map((item) => item.id)).toEqual(["old-1", "x"]);
      expect(useShoppingListStore().items.map((item) => item.id)).toEqual(["old-s", "s1"]);
      expect(useRecipeBookStore().recipes.map((item) => item.id)).toEqual(["old-r", "r1"]);
      expect(useRecipeBookStore().collections.map((item) => item.name)).toEqual(["Old", "Dinners"]);
    });

    it("returns how many items were added, skipped and updated", () => {
      const summary = useApplyImport().merge(importedData(), "keep-existing");

      expect(summary.profiles).toEqual({ added: 1, skipped: 0, updated: 0 });
      expect(summary.products).toEqual({ added: 1, skipped: 0, updated: 0 });
    });

    it("applies the chosen rule to an item that exists in both", () => {
      const imported = importedData((file) => {
        file.data.profiles.items = [{ ...profile, id: "old", name: "From file" }];
        file.data.profiles.activeProfileId = "old";
      });

      useApplyImport().merge(imported, "keep-existing");
      expect(useProfileStore().profiles[0]?.name).toBe("Old home");

      const summary = useApplyImport().merge(imported, "use-imported");

      expect(useProfileStore().profiles[0]?.name).toBe("From file");
      expect(summary.profiles).toEqual({ added: 0, skipped: 0, updated: 1 });
    });
  });
});
