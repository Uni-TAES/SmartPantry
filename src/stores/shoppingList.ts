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

    //US54 - Remove a shopping list item
    removeItem(id: string) {
      const exists = this.items.some((item) => item.id === id);

      if (!exists) throw new Error("Item not found.");

      this.items = this.items.filter((item) => item.id !== id);
    },
  },
  persist: true,
});