import { productSchema, type CreateProductData, type Product, createProductSchema } from "@/schemas/product";
import { defineStore } from "pinia";
export type Category = {
  id: string;
  name: string;
};

interface PantryState {
  products: Product[];
  categories: Category[];
}

export const usePantryStore = defineStore("pantry", {
  state: (): PantryState => ({
    products: [],
    categories: [],
  }),
  actions: {
    // US11 - Add Pantry Items
    // adds a product, Omit type will ignore the id from being passed to the method as the user will not have to type it manually
    addProduct(product: Omit<Product, "id">) {
      const result = createProductSchema.safeParse(product);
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
      const exists = this.products.some((product: Product) => product.id === id);

      if (!exists) throw new Error("Product not found.");

      this.products = this.products.filter((product: Product) => product.id !== id);
    },
  },
  persist: {
    afterHydrate({ store }) {
      store.products = store.products.map((product: Product) => ({
        ...product,
        expirationDate: product.expirationDate
          ? new Date(product.expirationDate)
          : null,
      }));
    },
  },
});
