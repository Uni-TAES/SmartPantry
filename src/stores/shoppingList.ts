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

    // US57
    toggleChecked(id: string) {
      const item = this.items.find((item) => item.id === id);

      if (!item) throw new Error("Item not found");

      item.checked = !item.checked;

      return item;
    },
  },
  persist: true,
});