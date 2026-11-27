import { defineStore } from "pinia";
import { shoppingItemSchema } from "@/schemas/shoppingItem";

export type ShoppingItem = {
  id: string;
  name: string;
  quantity: number | null;
  unit: string;
  checked: boolean;
};

export type NewShoppingItem = {
  name: string;
  quantity?: number | null;
  unit?: string;
};

export type AddMissingResult = { added: number; merged: number };

interface ShoppingListState {
  items: ShoppingItem[];
}

export const useShoppingListStore = defineStore("shoppingList", {
  state: (): ShoppingListState => ({
    items: [],
  }),
  actions: {
    //US51
    addItem(input: NewShoppingItem) {
      const result = shoppingItemSchema.safeParse({
        name: input.name,
        quantity: input.quantity ?? null,
        unit: input.unit ?? "",
      });

      if (!result.success) throw new Error(result.error.issues[0]?.message);

      const item: ShoppingItem = {
        ...result.data,
        id: crypto.randomUUID(),
        checked: false,
      };

      this.items.push(item);

      return item;
    },

    // US52
    updateItem(id: string, input: NewShoppingItem) {
      const item = this.items.find((item) => item.id === id);

      if (!item) {
        throw new Error("Shopping list item not found.");
      }

      const result = shoppingItemSchema.safeParse({
        name: input.name,
        quantity: input.quantity ?? null,
        unit: input.unit ?? "",
      });

      if (!result.success) {
        throw new Error(result.error.issues[0]?.message);
      }

      Object.assign(item, result.data);

      return item;
    },

    //US54 - Remove a shopping list item
    removeItem(id: string) {
      const exists = this.items.some((item) => item.id === id);

      if (!exists) throw new Error("Item not found.");

      this.items = this.items.filter((item) => item.id !== id);
    },

    // US57
    toggleChecked(id: string) {
      const item = this.items.find((item) => item.id === id);

      if (!item) throw new Error("Item not found");

      item.checked = !item.checked;

      return item;
    },

    //US55 - Add missing ingredients from a recipe
    addMissingIngredients(ingredients: NewShoppingItem[]): AddMissingResult {
      // Validate everything first: either all are added or none
      const parsed = ingredients.map((input) => {
        const result = shoppingItemSchema.safeParse({
          name: input.name,
          quantity: input.quantity ?? null,
          unit: input.unit ?? "",
        });
        if (!result.success) throw new Error(result.error.issues[0]?.message);
        return result.data;
      });

      let added = 0;
      let merged = 0;

      for (const data of parsed) {
        // Duplicate rule: merge with an unchecked item of the same name and unit
        const existing = this.items.find(
          (i) =>
            !i.checked &&
            i.name.toLowerCase() === data.name.toLowerCase() &&
            i.unit.toLowerCase() === data.unit.toLowerCase(),
        );

        if (existing) {
          existing.quantity =
            existing.quantity !== null && data.quantity !== null
              ? existing.quantity + data.quantity
              : (existing.quantity ?? data.quantity);
          merged++;
        } else {
          this.items.push({ ...data, id: crypto.randomUUID(), checked: false });
          added++;
        }
      }

      return { added, merged };
    },
  },
  persist: true,
});