import { defineStore } from "pinia";
import { shoppingItemSchema, unitSchema } from "@/schemas/shoppingItem";
import { productSchema, type Product } from "@/schemas/product";
import { usePantryStore } from "@/stores/pantry";
import { fromDateInput } from "@/lib/expiration";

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

// US59
export type TransferDraft = {
  itemId: string;
  categoryId: string;
  quantity: string;
  unit: string;
  expirationDate: string; 
};

export type TransferField = "categoryId" | "quantity" | "unit" | "expirationDate" | "item";
export type TransferItemErrors = Partial<Record<TransferField, string>>;
export type TransferErrors = Record<string, TransferItemErrors>;

export type TransferResult =
  | { ok: true; transferred: number }
  | { ok: false; errors: TransferErrors; message?: string };

const TRANSFER_FIELD: Record<string, TransferField> = {
  storage: "categoryId",
  quantity: "quantity",
  measurementUnit: "unit",
  expirationDate: "expirationDate",
};

interface ShoppingListState {
  items: ShoppingItem[];
}

export const useShoppingListStore = defineStore("shoppingList", {
  state: (): ShoppingListState => ({
    items: [],
  }),
    getters: {
    // US59
    checkedItems: (state): ShoppingItem[] => state.items.filter((item) => item.checked),
  },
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
        // US59
    transferChecked(drafts: TransferDraft[]): TransferResult {
      const pantry = usePantryStore();
      const errors: TransferErrors = {};
      const products: Omit<Product, "id">[] = [];
      const itemErrors: TransferItemErrors = {};

      if (drafts.length === 0) {
        return { ok: false, errors, message: "Select at least one purchased item." };
      }

      if (new Set(drafts.map((draft) => draft.itemId)).size !== drafts.length) {
        return { ok: false, errors, message: "The same item was selected more than once." };
      }

      for (const draft of drafts) {
        const item = this.items.find((candidate) => candidate.id === draft.itemId);

        if (!item?.checked) {
          errors[draft.itemId] = { item: "This item is no longer marked as purchased." };
          continue;
        }

        const category = pantry.categories.find((candidate) => candidate.id === draft.categoryId);

        const result = productSchema.safeParse({
          name: item.name,
          categoryId: category?.id,
          storage: category?.name ?? "",
          imageUrl: null,
          quantity: draft.quantity,
          measurementUnit: draft.unit,
          expirationDate: fromDateInput(draft.expirationDate),
        });

        if (!result.success) {
          for (const issue of result.error.issues) {
            const field = TRANSFER_FIELD[String(issue.path[0])] ?? "item";

            if (!itemErrors[field]) {
              itemErrors[field] = field === "categoryId" ? "Select a category" : issue.message;
            }
          }
        }

        const unit = unitSchema.safeParse(draft.unit);

        if (!unit.success && !itemErrors.unit) {
          itemErrors.unit = unit.error.issues[0]?.message ?? "Invalid unit";
        }

        if (!result.success || Object.keys(itemErrors).length > 0) {
          errors[draft.itemId] = itemErrors;
          continue;
        }

        products.push(result.data);
      }

      if (Object.keys(errors).length > 0) return { ok: false, errors };

      const pantryBefore = [...pantry.products];
      const itemsBefore = [...this.items];

      try {
        for (const product of products) pantry.addProduct(product);

        const transferred = new Set(drafts.map((draft) => draft.itemId));
        this.items = this.items.filter((item) => !transferred.has(item.id));

        return { ok: true, transferred: products.length };
      } catch (error) {
        // Roll back so nothing is lost or duplicated and the transfer can be retried
        pantry.products = pantryBefore;
        this.items = itemsBefore;

        return {
          ok: false,
          errors: {},
          message: error instanceof Error ? error.message : "Unable to transfer the items.",
        };
      }
    },
  },
  persist: true,
});