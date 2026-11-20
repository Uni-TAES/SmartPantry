import {
  productSchema,
  type Product,
  type CreateProductData,
} from "@/schemas/product";
import { defineStore } from "pinia";
import { getExpirationStatus } from "@/lib/expiration";
import { expirationNow } from "@/composables/useExpirationClock";

export type Category = {
  id: string;
  name: string;
};

function defaultCategories(): Category[] {
  return [
    { id: "storage-fridge", name: "Fridge" },
    { id: "storage-freezer", name: "Freezer" },
    { id: "storage-pantry", name: "Pantry" },
  ];
}

// export type Product = {
//   id?: string;
//   categoryId?: string;
//   name: string; // ac2
//   storage: string; //ac3
//   quantity: string; //ac4
//   measurementUnit: string; //ac5
//   expirationDate: Date | null; // ac6
//   imageUrl: string | null
// };

interface PantryState {
  products: Product[];
  categories: Category[];
}

export const usePantryStore = defineStore("pantry", {
  state: (): PantryState => ({
    products: [],
    categories: defaultCategories(),
  }),
  actions: {
    // US11 - Add Pantry Items
    // adds a product, Omit type will ignore the id from being passed to the method as the user will not have to type it manually
    addProduct(product: CreateProductData) {
      const result = productSchema.safeParse(product);

      if (!result.success) {
        throw new Error(result.error.issues[0]?.message);
      }

      const newProduct: Product = {
        ...result.data,
        id: crypto.randomUUID(),
      };

      this.products.push(newProduct);
    },
    // US17 - Remove a product from the pantry
    deleteProduct(id: string) {
      const exists = this.products.some((product) => product.id === id);

      if (!exists) throw new Error("Product not found.");

      this.products = this.products.filter((product) => product.id !== id);
    },

    // US15 - Edit an existing product
    updateProduct(id: string, data: CreateProductData) {
      const index = this.products.findIndex((p) => p.id === id);
      if (index === -1) throw new Error("Product not found.");

      const result = productSchema.safeParse(data);
      if (!result.success) throw new Error(result.error.issues[0]?.message);

      const existing = this.products[index]!;

      this.products[index] = {
        ...existing,
        ...result.data,
        id,
      };
    },

    // US19 - Create a category
    addCategory(name: string): Category {
      const trimmed = name.trim();

      if (!trimmed) throw new Error("Category name is required");

      const exists = this.categories.some(
        (c) => c.name.trim().toLowerCase() === trimmed.toLowerCase(),
      );

      if (exists) throw new Error("Category already exists");

      const category: Category = { id: crypto.randomUUID(), name: trimmed };
      this.categories.push(category);

      return category;
    },
  },

  getters: {
    expiringSoon: (state): Product[] => {
      const now = expirationNow.value ?? new Date();

      return state.products.filter(
        (product) =>
          getExpirationStatus(product.expirationDate, now) === "expiring-soon",
      );
    },
  },

  persist: {
    afterHydrate({ store }) {
      // Older saved pantries have no predefined categories. Preserve custom
      // category IDs and avoid duplicating an existing name during migration.
      const categories: Category[] = store.categories;
      const missingDefaults = defaultCategories().filter(
        (predefined) => !categories.some(
          (category) => category.name.trim().toLowerCase() === predefined.name.toLowerCase(),
        ),
      );
      store.categories = [...categories, ...missingDefaults];

      store.products = store.products.map((product: Product) => ({
        ...product,
        expirationDate: product.expirationDate
          ? new Date(product.expirationDate)
          : null,
      }));
    },
  },
});