import { beforeEach, describe, expect, it } from "vitest";
import { createPinia, setActivePinia } from "pinia";
import piniaPluginPersistedstate from "pinia-plugin-persistedstate";
import { nextTick, createApp } from "vue";


import { useShoppingListStore } from "../shoppingList";
import { useProfileStore } from "../profile";

function freshPinia() {
  const pinia = createPinia();
  pinia.use(piniaPluginPersistedstate);
  createApp({}).use(pinia);
  setActivePinia(pinia);
}

describe("Shopping list store", () => {
  beforeEach(() => {
    localStorage.clear();
    freshPinia();
  });

  it("starts empty", () => {
    expect(useShoppingListStore().items).toEqual([]);
  });

  describe("addItem (US51)", () => {
    it("adds an unchecked item with only a name", () => {
      const store = useShoppingListStore();

      store.addItem({ name: "Bread" });

      expect(store.items).toHaveLength(1);
      expect(store.items[0]).toMatchObject({
        name: "Bread",
        quantity: null,
        unit: "",
        checked: false,
      });
      expect(store.items[0].id).toBeTruthy();
    });

    it("stores the optional quantity and unit", () => {
      const store = useShoppingListStore();

      store.addItem({ name: "Milk", quantity: 2, unit: "liters" });

      expect(store.items[0]).toMatchObject({ quantity: 2, unit: "liters" });
    });

    it("trims the name", () => {
      const store = useShoppingListStore();

      store.addItem({ name: "  Eggs  " });

      expect(store.items[0].name).toBe("Eggs");
    });

    it("rejects an empty name", () => {
      const store = useShoppingListStore();

      expect(() => store.addItem({ name: "" })).toThrow("Name is required");
      expect(store.items).toHaveLength(0);
    });

    it("rejects a whitespace-only name", () => {
      const store = useShoppingListStore();

      expect(() => store.addItem({ name: "   " })).toThrow("Name is required");
      expect(store.items).toHaveLength(0);
    });

    it("rejects a quantity of zero", () => {
      const store = useShoppingListStore();

      expect(() => store.addItem({ name: "Milk", quantity: 0 })).toThrow(
        "Quantity must be greater than zero",
      );
      expect(store.items).toHaveLength(0);
    });

    it("rejects a negative quantity", () => {
      const store = useShoppingListStore();

      expect(() => store.addItem({ name: "Milk", quantity: -1 })).toThrow(
        "Quantity must be greater than zero",
      );
    });

    it("rejects a quantity that is not a number", () => {
      const store = useShoppingListStore();

      expect(() => store.addItem({ name: "Milk", quantity: Number.NaN })).toThrow(
        "Quantity must be a number",
      );
      expect(store.items).toHaveLength(0);
    });

    it("rejects a unit without a quantity", () => {
      const store = useShoppingListStore();

      expect(() => store.addItem({ name: "Orange Juice", unit: "liters" })).toThrow(
        "Enter a quantity for the unit",
      );
      expect(store.items).toHaveLength(0);
    });

    it("accepts a quantity without a unit", () => {
      const store = useShoppingListStore();

      store.addItem({ name: "Eggs", quantity: 12 });

      expect(store.items[0]).toMatchObject({ quantity: 12, unit: "" });
    });
    it.each(["2", "l1ters", "5kg", "#"])("rejects the unit %j", (unit) => {
      const store = useShoppingListStore();

      expect(() => store.addItem({ name: "Milk", quantity: 2, unit })).toThrow(
        "Unit must be text, without numbers",
      );
      expect(store.items).toHaveLength(0);
    });

    it.each(["kg", "fl oz", "g/ml", "units", "Liters"])(
      "accepts the unit %j",
      (unit) => {
        const store = useShoppingListStore();

        store.addItem({ name: "Milk", quantity: 2, unit });

        expect(store.items[0].unit).toBe(unit);
      },
    );
  });

  describe("removeItem (US54)", () => {
    it("removes an unchecked item", () => {
      const store = useShoppingListStore();
      const item = store.addItem({ name: "Milk" });

      store.removeItem(item.id);

      expect(store.items).toHaveLength(0);
    });

    it("removes a checked item", () => {
      const store = useShoppingListStore();
      const item = store.addItem({ name: "Bread" });
      store.items[0].checked = true;

      store.removeItem(item.id);

      expect(store.items).toHaveLength(0);
    });

    it("only removes the selected item", () => {
      const store = useShoppingListStore();
      const milk = store.addItem({ name: "Milk" });
      store.addItem({ name: "Bread" });

      store.removeItem(milk.id);

      expect(store.items).toHaveLength(1);
      expect(store.items[0].name).toBe("Bread");
    });

    it("throws when the item does not exist", () => {
      const store = useShoppingListStore();
      store.addItem({ name: "Milk" });

      expect(() => store.removeItem("unknown-id")).toThrow("Item not found.");
      expect(store.items).toHaveLength(1);
    });

    it("persists the removal after a restart", async () => {
      const store = useShoppingListStore();
      const milk = store.addItem({ name: "Milk" });
      store.addItem({ name: "Bread" });
      await nextTick();

      store.removeItem(milk.id);
      await nextTick();

      // Simulates restarting the application
      freshPinia();

      const restored = useShoppingListStore();
      expect(restored.items).toHaveLength(1);
      expect(restored.items[0].name).toBe("Bread");
    });

    // Ajusta o import e o nome da store da despensa
    // it("does not modify pantry stock", () => {
    //   const pantry = usePantryStore();
    //   const store = useShoppingListStore();
    //   const item = store.addItem({ name: "Milk" });
    //   const before = JSON.parse(JSON.stringify(pantry.$state));
    //
    //   store.removeItem(item.id);
    //
    //   expect(pantry.$state).toEqual(before);
    // });
  });

  describe("persistence (US50)", () => {
    it("saves the items locally and restores them after a restart", async () => {
      const store = useShoppingListStore();

      store.addItem({ name: "Milk", quantity: 2, unit: "liters" });
      await nextTick();

      const saved = JSON.parse(localStorage.getItem("shoppingList") ?? "{}");
      expect(saved.items).toHaveLength(1);

      // Simulates restarting the application
      freshPinia();

      const restored = useShoppingListStore();
      expect(restored.items).toHaveLength(1);
      expect(restored.items[0]).toMatchObject({ name: "Milk", quantity: 2, unit: "liters" });
    });
  });

  describe("household profiles (US50)", () => {
    it("is shared across profiles: switching the active profile keeps the items", () => {
      const profileStore = useProfileStore();
      const store = useShoppingListStore();

      store.addItem({ name: "Milk" });
      const before = JSON.parse(JSON.stringify(store.items));

      profileStore.$patch({ activeProfileId: "profile-1" });
      profileStore.$patch({ activeProfileId: "profile-2" });

      expect(store.items).toEqual(before);
    });
  });
});