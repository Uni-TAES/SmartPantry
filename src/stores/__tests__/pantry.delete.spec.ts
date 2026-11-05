import { beforeEach, describe, expect, it } from "vitest";
import { createPinia, setActivePinia } from "pinia";
import { usePantryStore } from "../pantry";

const milk = {
  name: "Milk",
  storage: "Fridge",
  quantity: "1",
  measurementUnit: "liter",
  expirationDate: null,
};

const eggs = {
  name: "Eggs",
  storage: "Fridge",
  quantity: "12",
  measurementUnit: "units",
  expirationDate: null,
};

describe("Pantry Store - delete product (US17)", () => {
  let store: ReturnType<typeof usePantryStore>;

  beforeEach(() => {
    setActivePinia(createPinia());
    store = usePantryStore();
  });

  it("removes the product with the given id", () => {
    store.addProduct(milk);
    const id = store.products[0].id;

    store.deleteProduct(id);

    expect(store.products).toHaveLength(0);
  });

  it("keeps the other products in the pantry", () => {
    store.addProduct(milk);
    store.addProduct(eggs);
    const milkId = store.products[0].id;

    store.deleteProduct(milkId);

    expect(store.products).toHaveLength(1);
    expect(store.products[0].name).toBe("Eggs");
  });

  it("throws when the product does not exist", () => {
    store.addProduct(milk);

    expect(() => store.deleteProduct("does-not-exist")).toThrow(
      "Product not found.",
    );
    expect(store.products).toHaveLength(1);
  });
});