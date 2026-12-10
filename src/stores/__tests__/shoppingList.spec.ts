import { beforeEach, describe, expect, it, vi } from "vitest";
import { createPinia, setActivePinia } from "pinia";
import piniaPluginPersistedstate from "pinia-plugin-persistedstate";
import { nextTick, createApp } from "vue";

import { useShoppingListStore, type TransferDraft } from "../shoppingList";

import { useProfileStore } from "../profile";
import { usePantryStore } from "../pantry";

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

  describe("updateItem (US52)", () => {
    it.each([false, true])(
      "updates the existing item and preserves checked=%s",
      (checked) => {
        const store = useShoppingListStore();
        const item = store.addItem({
          name: "Milk",
          quantity: 2,
          unit: "liters",
        });
        const other = store.addItem({ name: "Bread" });

        store.items[0].checked = checked;

        store.updateItem(item.id, {
          name: "  Oat milk  ",
          quantity: 3,
          unit: "liters",
        });

        expect(store.items).toHaveLength(2);
        expect(store.items[0]).toEqual({
          id: item.id,
          name: "Oat milk",
          quantity: 3,
          unit: "liters",
          checked,
        });
        expect(store.items[1]).toEqual(other);
      },
    );

    it("allows clearing the optional quantity and unit", () => {
      const store = useShoppingListStore();
      const item = store.addItem({
        name: "Milk",
        quantity: 2,
        unit: "liters",
      });

      store.updateItem(item.id, { name: "Milk" });

      expect(store.items[0]).toMatchObject({
        quantity: null,
        unit: "",
      });
    });

    it.each([
      { name: "   ", quantity: 2, unit: "liters" },
      { name: "Milk", quantity: 0, unit: "liters" },
      { name: "Milk", quantity: -1, unit: "liters" },
      { name: "Milk", quantity: Number.NaN, unit: "liters" },
      { name: "Milk", quantity: 2, unit: "5kg" },
      { name: "Milk", quantity: null, unit: "liters" },
    ])("rejects invalid changes without modifying the item: %j", (input) => {
      const store = useShoppingListStore();
      const item = store.addItem({
        name: "Milk",
        quantity: 2,
        unit: "liters",
      });
      const before = { ...store.items[0] };

      expect(() => store.updateItem(item.id, input)).toThrow(Error);

      expect(store.items).toEqual([before]);
    });

    it("rejects an unknown item without changing the list", () => {
      const store = useShoppingListStore();
      store.addItem({ name: "Bread" });
      const before = store.items.map((item) => ({ ...item }));

      expect(() =>
        store.updateItem("missing-id", { name: "Milk" }),
      ).toThrow("Shopping list item not found.");

      expect(store.items).toEqual(before);
    });

    it("restores edited details and checked status after a restart", async () => {
      const store = useShoppingListStore();
      const item = store.addItem({ name: "Milk" });
      store.items[0].checked = true;

      store.updateItem(item.id, {
        name: "Oat milk",
        quantity: 3,
        unit: "liters",
      });
      await nextTick();

      freshPinia();

      expect(useShoppingListStore().items).toEqual([
        {
          id: item.id,
          name: "Oat milk",
          quantity: 3,
          unit: "liters",
          checked: true,
        },
      ]);
    });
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

    it("does not modify pantry stock", () => {
      const pantry = usePantryStore();
      const store = useShoppingListStore();
      const item = store.addItem({ name: "Milk" });
      const before = JSON.parse(JSON.stringify(pantry.$state));

      store.removeItem(item.id);

      expect(pantry.$state).toEqual(before);
    });
  });

  describe("toggleChecked (US57)", () => {
    it("marks an item to buy as purchased", () => {
      const store = useShoppingListStore();
      const item = store.addItem({ name: "Milk" });

      store.toggleChecked(item.id);

      expect(store.items[0].checked).toBe(true);
    });

    it("unmarks a purchased item", () => {
      const store = useShoppingListStore();
      const item = store.addItem({ name: "Milk" });

      store.toggleChecked(item.id);
      store.toggleChecked(item.id);

      expect(store.items[0].checked).toBe(false);
    });

    it("only changes the selected item", () => {
      const store = useShoppingListStore();
      const milk = store.addItem({ name: "Milk" });
      store.addItem({ name: "Eggs" });

      store.toggleChecked(milk.id);

      expect(store.items.map((i) => i.checked)).toEqual([true, false]);
    });

    it("rejects an unknown item", () => {
      const store = useShoppingListStore();

      expect(() => store.toggleChecked("missing")).toThrow("Item not found");
    });

    it("does not transfer the item to the pantry", () => {
      const store = useShoppingListStore();
      const pantryBefore = JSON.stringify(usePantryStore().$state);
      const item = store.addItem({ name: "Milk" });

      store.toggleChecked(item.id);

      expect(store.items).toHaveLength(1);
      expect(JSON.stringify(usePantryStore().$state)).toBe(pantryBefore);
    });

    it("keeps the purchase status after restarting the application", async () => {
      const store = useShoppingListStore();
      const item = store.addItem({ name: "Milk" });

      store.toggleChecked(item.id);
      await nextTick();

      // Simulates restarting the application
      freshPinia();

      expect(useShoppingListStore().items[0].checked).toBe(true);
    });
  });

  describe("transferChecked (US59)", () => {
    function setup() {
      const store = useShoppingListStore();
      const pantry = usePantryStore();
      const milk = store.addItem({ name: "Milk", quantity: 2, unit: "liters" });
      const bread = store.addItem({ name: "Bread" });
      const rice = store.addItem({ name: "Rice" });

      store.toggleChecked(milk.id);
      store.toggleChecked(bread.id);

      return { store, pantry, milk, bread, rice };
    }

    const draft = (itemId: string, overrides: Partial<TransferDraft> = {}): TransferDraft => ({
      itemId,
      categoryId: "storage-fridge",
      quantity: "2",
      unit: "liters",
      expirationDate: "",
      ...overrides,
    });

    it("lists only the checked items", () => {
      const { store } = setup();

      expect(store.checkedItems.map((item) => item.name)).toEqual(["Milk", "Bread"]);
    });

    it("creates a pantry entry per item with the chosen values", () => {
      const { store, pantry, milk, bread } = setup();

      const result = store.transferChecked([
        draft(milk.id, { expirationDate: "2027-01-10" }),
        draft(bread.id, { categoryId: "storage-pantry", quantity: "1", unit: "loaf" }),
      ]);

      expect(result).toEqual({ ok: true, transferred: 2 });
      expect(pantry.products).toHaveLength(2);
      expect(pantry.products[0]).toMatchObject({
        name: "Milk",
        categoryId: "storage-fridge",
        storage: "Fridge",
        quantity: "2",
        measurementUnit: "liters",
      });
      expect(pantry.products[0]?.expirationDate).toBeInstanceOf(Date);
      expect(pantry.products[1]).toMatchObject({ name: "Bread", storage: "Pantry" });
      expect(pantry.products[1]?.expirationDate).toBeNull();
    });

    it("removes the transferred items and leaves the unchecked ones unchanged", () => {
      const { store, milk, bread, rice } = setup();

      store.transferChecked([
        draft(milk.id),
        draft(bread.id, { quantity: "1", unit: "loaf" }),
      ]);

      expect(store.items).toEqual([rice]);
    });

    it("accepts predefined and custom categories", () => {
      const { store, pantry, milk } = setup();
      const cellar = pantry.addCategory("Cellar");

      const result = store.transferChecked([draft(milk.id, { categoryId: cellar.id })]);

      expect(result.ok).toBe(true);
      expect(pantry.products[0]).toMatchObject({ categoryId: cellar.id, storage: "Cellar" });
    });

    it("rejects invalid values, identifies the items and changes nothing", () => {
      const { store, pantry, milk, bread } = setup();

      const result = store.transferChecked([
        draft(milk.id, { quantity: "0", unit: "" }),
        draft(bread.id, { categoryId: "", quantity: "1", unit: "loaf" }),
      ]);

      expect(result).toMatchObject({
        ok: false,
        errors: {
          [milk.id]: {
            quantity: "Quantity must be a positive number",
            unit: "Measurement unit is required",
          },
          [bread.id]: { categoryId: "Select a category" },
        },
      });
      expect(pantry.products).toHaveLength(0);
      expect(store.items).toHaveLength(3);
      expect(store.checkedItems).toHaveLength(2);
    });

    it("reports errors only on the items that have them", () => {
      const { store, milk, bread } = setup();

      const result = store.transferChecked([
        draft(milk.id, { quantity: "0" }),
        draft(bread.id, { quantity: "1", unit: "loaf" }),
      ]);

      expect(result.ok).toBe(false);
      expect(Object.keys("errors" in result ? result.errors : {})).toEqual([milk.id]);
    });

    it("requires a quantity and a unit even when the shopping item has none", () => {
      const { store, bread } = setup();

      const result = store.transferChecked([draft(bread.id, { quantity: "", unit: "" })]);

      expect(result).toMatchObject({
        ok: false,
        errors: {
          [bread.id]: {
            quantity: "Quantity is required",
            unit: "Measurement unit is required",
          },
        },
      });
    });

    it("does not transfer an item that is not checked", () => {
      const { store, pantry, rice } = setup();

      const result = store.transferChecked([draft(rice.id)]);

      expect(result.ok).toBe(false);
      expect(pantry.products).toHaveLength(0);
      expect(store.items).toHaveLength(3);
    });

    it("rejects an empty transfer and the same item twice", () => {
      const { store, pantry, milk } = setup();

      expect(store.transferChecked([]).ok).toBe(false);
      expect(store.transferChecked([draft(milk.id), draft(milk.id)]).ok).toBe(false);
      expect(pantry.products).toHaveLength(0);
    });

    it("loses nothing when the transfer fails and creates no duplicates on retry", () => {
      const { store, pantry, milk, bread } = setup();
      const drafts = [draft(milk.id), draft(bread.id, { quantity: "1", unit: "loaf" })];
      const original = pantry.addProduct;
      const spy = vi
        .spyOn(pantry, "addProduct")
        .mockImplementationOnce(original)
        .mockImplementationOnce(() => {
          throw new Error("Storage is full");
        });

      const failed = store.transferChecked(drafts);

      expect(failed).toMatchObject({ ok: false, message: "Storage is full" });
      expect(pantry.products).toHaveLength(0);
      expect(store.items).toHaveLength(3);

      spy.mockRestore();
      const retry = store.transferChecked(drafts);

      expect(retry.ok).toBe(true);
      expect(pantry.products).toHaveLength(2);
      expect(store.items.map((item) => item.name)).toEqual(["Rice"]);
    });

    it("does not duplicate pantry entries when confirmed twice", () => {
      const { store, pantry, milk } = setup();

      expect(store.transferChecked([draft(milk.id)]).ok).toBe(true);
      expect(store.transferChecked([draft(milk.id)]).ok).toBe(false);
      expect(pantry.products).toHaveLength(1);
    });

    it("keeps the transfer after restarting the application", async () => {
      const { store, milk, bread } = setup();

      store.transferChecked([
        draft(milk.id),
        draft(bread.id, { quantity: "1", unit: "loaf" }),
      ]);
      await nextTick();

      freshPinia();

      expect(useShoppingListStore().items.map((item) => item.name)).toEqual(["Rice"]);
      expect(useShoppingListStore().items.map((product: { name: string }) => product.name)).toEqual(["Eggs"]);
    });

    it.each(["2", "l1ters", "5kg", "#"])("rejects the unit %j", (unit) => {
      const { store, pantry, milk } = setup();

      const result = store.transferChecked([draft(milk.id, { unit })]);

      expect(result).toMatchObject({
        ok: false,
        errors: { [milk.id]: { unit: "Unit must be text, without numbers" } },
      });
      expect(pantry.products).toHaveLength(0);
      expect(store.items).toHaveLength(3);
    });

    it.each(["kg", "fl oz", "g/ml", "Liters"])("accepts the unit %j", (unit) => {
      const { store, pantry, milk } = setup();

      expect(store.transferChecked([draft(milk.id, { unit })]).ok).toBe(true);
      expect(pantry.products[0]?.measurementUnit).toBe(unit);
    });
  });

  describe("addMissingIngredients (US55)", () => {
    it("adds the ingredients as unchecked items, keeping name, quantity and unit", () => {
      const store = useShoppingListStore();

      const result = store.addMissingIngredients([
        { name: "Flour", quantity: 500, unit: "g" },
        { name: "Eggs", quantity: 3 },
      ]);

      expect(result).toEqual({ added: 2, merged: 0 });
      expect(store.items).toHaveLength(2);
      expect(store.items[0]).toMatchObject({
        name: "Flour",
        quantity: 500,
        unit: "g",
        checked: false,
      });
      expect(store.items[1]).toMatchObject({
        name: "Eggs",
        quantity: 3,
        unit: "",
        checked: false,
      });
    });

    it("does nothing when there are no missing ingredients", () => {
      const store = useShoppingListStore();

      expect(store.addMissingIngredients([])).toEqual({ added: 0, merged: 0 });
      expect(store.items).toHaveLength(0);
    });

    it("sums the quantity when the item is already on the list", () => {
      const store = useShoppingListStore();
      store.addItem({ name: "Milk", quantity: 1, unit: "liters" });

      const result = store.addMissingIngredients([
        { name: "milk", quantity: 2, unit: "Liters" },
      ]);

      expect(result).toEqual({ added: 0, merged: 1 });
      expect(store.items).toHaveLength(1);
      expect(store.items[0].quantity).toBe(3);
    });

    it("adds a new line when the existing item was already checked", () => {
      const store = useShoppingListStore();
      const item = store.addItem({ name: "Milk", quantity: 1, unit: "liters" });
      store.toggleChecked(item.id);

      store.addMissingIngredients([{ name: "Milk", quantity: 2, unit: "liters" }]);

      expect(store.items).toHaveLength(2);
      expect(store.items[1]).toMatchObject({ quantity: 2, checked: false });
    });

    it("follows the same rule on repeated additions", () => {
      const store = useShoppingListStore();
      const missing = [{ name: "Flour", quantity: 500, unit: "g" }];

      store.addMissingIngredients(missing);
      store.addMissingIngredients(missing);

      expect(store.items).toHaveLength(1);
      expect(store.items[0].quantity).toBe(1000);
    });

    it("adds nothing if one ingredient is invalid", () => {
      const store = useShoppingListStore();

      expect(() =>
        store.addMissingIngredients([
          { name: "Flour", quantity: 500, unit: "g" },
          { name: "", quantity: 1 },
        ]),
      ).toThrow("Name is required");
      expect(store.items).toHaveLength(0);
    });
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