import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import { createPinia, setActivePinia } from "pinia";
import { Product, usePantryStore } from "../pantry";

describe("Pantry Store", () => {
  let pantryStore: ReturnType<typeof usePantryStore>;

  beforeEach(() => {
    setActivePinia(createPinia());
    pantryStore = usePantryStore();
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("Initial State", () => {
    it("should initialize with the default pantry values", () => {
      expect(pantryStore.products).toStrictEqual([]);
      expect(pantryStore.categories).toStrictEqual([
        { id: "storage-fridge", name: "Fridge" },
        { id: "storage-freezer", name: "Freezer" },
        { id: "storage-pantry", name: "Pantry" },
      ]);
    });
  });

  describe("Add product", () => {
    it("should add a product to the pantry", () => {
      const product: Omit<Product, "id"> = {
        name: "Milk",
        expirationDate: new Date("2027-12-31"),
        measurementUnit: "liters",
        quantity: "2",
        storage: "Fridge",
        categoryId: "123",
      };
      pantryStore.addProduct(product);
      expect(pantryStore.products).toHaveLength(1);

      const productInPantry = pantryStore.products[0];
      expect(productInPantry.name).toBe("Milk");
      expect(productInPantry.storage).toBe("Fridge");
      expect(productInPantry.quantity).toBe("2");
      expect(productInPantry.measurementUnit).toBe("liters");
      expect(productInPantry.expirationDate).toEqual(new Date("2027-12-31"));
      expect(productInPantry.id).toBeDefined();
    });

    it("can add multiple products", () => {
      const store = usePantryStore();

      store.addProduct({
        name: "Milk",
        storage: "Fridge",
        quantity: "1",
        measurementUnit: "liter",
        expirationDate: null,
      });

      store.addProduct({
        name: "Eggs",
        storage: "Fridge",
        quantity: "12",
        measurementUnit: "units",
        expirationDate: null,
      });

      expect(store.products).toHaveLength(2);
      expect(store.products.map((p) => p.name)).toEqual(["Milk", "Eggs"]);
    });

    it("does not mutate the original object passed to addProduct", () => {
      const store = usePantryStore();
      const input = {
        name: "Butter",
        storage: "Fridge",
        quantity: "250",
        measurementUnit: "g",
        expirationDate: null,
      };

      store.addProduct(input);
      expect(input).not.toHaveProperty("id");
    });

    it("does not add a product when name is missing", () => {
      expect(() =>
        pantryStore.addProduct({
          name: "",
          storage: "Fridge",
          quantity: "1",
          expirationDate: null,
          measurementUnit: "liter",
          categoryId: "123",
        }),
      ).toThrow("Name is required");
    });

    it("does not add a product when quantity is missing", () => {
      expect(() =>
        pantryStore.addProduct({
          name: "Milk",
          expirationDate: null,
          measurementUnit: "liter",
          quantity: "",
          storage: "Fridge",
          categoryId: "123",
        }),
      ).toThrow("Quantity is required");
    });
    it("trims the product name before saving", () => {
      const store = usePantryStore();

      store.addProduct({
        name: "  Milk  ",
        storage: "Fridge",
        quantity: "1",
        measurementUnit: "liter",
        expirationDate: null,
      });

      expect(store.products[0].name).toBe("Milk");
    });

    it.each(["2", "0.5", "1.5", " 2 "])(
      "accepts a positive numeric quantity: %j",
      (quantity) => {
        pantryStore.addProduct({
          name: "Milk",
          storage: "Fridge",
          quantity,
          measurementUnit: "liters",
          expirationDate: null,
        });

        expect(pantryStore.products).toHaveLength(1);
        expect(pantryStore.products[0]!.quantity).toBe(quantity.trim());
      },
    );

    it.each([
      "",
      "   ",
      "abc",
      "2abc",
      "0",
      "-2",
      "NaN",
      "Infinity",
      "1e309",
      "0x10",
    ])("rejects an invalid quantity without adding a product: %j", (quantity) => {
      expect(() =>
        pantryStore.addProduct({
          name: "Milk",
          storage: "Fridge",
          quantity,
          measurementUnit: "liters",
          expirationDate: null,
        }),
      ).toThrow(/quantity/i);

      expect(pantryStore.products).toHaveLength(0);
    });
  });

  describe("US19 - Add category", () => {
    it("should create a category and add it to the store", () => {
      const initialCount = pantryStore.categories.length;
      const category = pantryStore.addCategory("  Dairy  ");

      expect(category).toEqual({ id: expect.any(String), name: "Dairy" });
      expect(pantryStore.categories).toHaveLength(initialCount + 1);
      expect(pantryStore.categories).toContainEqual(category);
    });

    it.each(["", "   "])("should reject an empty name: %j", (name) => {
      expect(() => pantryStore.addCategory(name)).toThrow(
        "Category name is required",
      );
    });

    it.each(["Dairy", "dairy", "  DAIRY  "])(
      "should reject a duplicate name: %j",
      (duplicate) => {
        pantryStore.addCategory("Dairy");
        const initialCount = pantryStore.categories.length;

        expect(() => pantryStore.addCategory(duplicate)).toThrow(
          "Category already exists",
        );
        expect(pantryStore.categories).toHaveLength(initialCount);
      },
    );

    it("should make the category available for future products", () => {
      const category = pantryStore.addCategory("Dairy");
      const base = {
        storage: "Fridge",
        quantity: "1",
        measurementUnit: "units",
        expirationDate: null,
        categoryId: category.id,
      };

      pantryStore.addProduct({ ...base, name: "Milk" });
      pantryStore.addProduct({ ...base, name: "Yogurt" });

      expect(pantryStore.products.map((p) => p.categoryId)).toEqual([
        category.id,
        category.id,
      ]);
    });
  });
});
