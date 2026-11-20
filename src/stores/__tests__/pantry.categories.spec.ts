import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createApp, nextTick } from "vue";
import { createPinia, setActivePinia } from "pinia";
import piniaPluginPersistedstate from "pinia-plugin-persistedstate";
import { usePantryStore } from "../pantry";

function loadPantry() {
  const pinia = createPinia();
  pinia.use(piniaPluginPersistedstate);
  createApp({}).use(pinia);
  setActivePinia(pinia);
  return usePantryStore();
}

describe("US24 storage categories", () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => localStorage.clear());

  it("rejects a custom category duplicating a predefined name", () => {
    const store = loadPantry();
    expect(() => store.addCategory("  fRiDgE  ")).toThrow("Category already exists");
    expect(store.categories).toHaveLength(3);
  });

  it("restores defaults for an old pantry without losing products or custom category IDs", async () => {
    localStorage.setItem("pantry", JSON.stringify({
      categories: [
        { id: "existing-fridge", name: " fridge " },
        { id: "existing-cellar", name: "Cellar" },
      ],
      products: [{
        id: "milk", name: "Milk", storage: "Cellar", categoryId: "existing-cellar",
        quantity: "2", measurementUnit: "liters", expirationDate: "2027-07-15T00:00:00.000Z",
      }],
    }));

    const store = loadPantry();
    expect(store.categories).toEqual([
      { id: "existing-fridge", name: " fridge " },
      { id: "existing-cellar", name: "Cellar" },
      { id: "storage-freezer", name: "Freezer" },
      { id: "storage-pantry", name: "Pantry" },
    ]);
    expect(store.products[0]!.categoryId).toBe("existing-cellar");
    expect(store.products[0]!.expirationDate).toBeInstanceOf(Date);

    await nextTick();
    const reloaded = loadPantry();
    expect(reloaded.categories).toEqual(store.categories);
    expect(reloaded.products[0]!.id).toBe("milk");
  });

  it("makes a new custom category available after reloading", async () => {
    const store = loadPantry();
    const category = store.addCategory("  Cellar  ");
    await nextTick();

    const reloaded = loadPantry();
    expect(reloaded.categories).toContainEqual({ id: category.id, name: "Cellar" });
    expect(reloaded.categories).toHaveLength(4);
  });

  it("supplies defaults when an older saved pantry has an empty category list", () => {
    localStorage.setItem("pantry", JSON.stringify({ products: [], categories: [] }));
    expect(loadPantry().categories.map((category) => category.name))
      .toEqual(["Fridge", "Freezer", "Pantry"]);
  });

  it("preserves a product's category assignment and later changes after reload", async () => {
    const store = loadPantry();
    const category = store.addCategory("Cellar");
    store.addProduct({ name: "Milk", storage: "Cellar", categoryId: category.id, quantity: "2", measurementUnit: "liters", expirationDate: null });
    await nextTick();
    const reloaded = loadPantry();
    const product = reloaded.products[0]!;
    expect(product.categoryId).toBe(category.id);
    reloaded.updateProduct(product.id, { ...product, storage: "Freezer", categoryId: "storage-freezer" });
    await nextTick();
    expect(loadPantry().products[0]).toMatchObject({ id: product.id, storage: "Freezer", categoryId: "storage-freezer" });
  });
});
