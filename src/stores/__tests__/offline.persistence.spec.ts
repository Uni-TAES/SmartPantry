import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createApp, nextTick } from "vue";
import { createPinia, setActivePinia } from "pinia";
import piniaPluginPersistedstate from "pinia-plugin-persistedstate";
import { usePantryStore } from "../pantry";
import { useShoppingListStore } from "../shoppingList";

function activatePersistedPinia() {
  const pinia = createPinia();
  pinia.use(piniaPluginPersistedstate);
  createApp({}).use(pinia);
  setActivePinia(pinia);
}

describe("Offline access to local data", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));
    activatePersistedPinia();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("keeps the pantry available after a reload while offline", async () => {
    usePantryStore().addProduct({
      name: "Milk",
      storage: "Fridge",
      quantity: "2",
      measurementUnit: "liters",
      expirationDate: null,
    });
    await nextTick();

    activatePersistedPinia();

    expect(usePantryStore().products.map((p: { name: string }) => p.name)).toEqual(["Milk"]);
    expect(fetch).not.toHaveBeenCalled();
  });

  it("keeps the shopping list available after a reload while offline", async () => {
    useShoppingListStore().$patch({
      items: [{ id: "1", name: "Eggs", quantity: 6, unit: "", checked: false }],
    });
    await nextTick();

    activatePersistedPinia();

    expect(useShoppingListStore().items.map((i: { name: string }) => i.name)).toEqual(["Eggs"]);
    expect(fetch).not.toHaveBeenCalled();
  });
});
