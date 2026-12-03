import { ref } from "vue";
import { useTimedNotification } from "@/composables/useTimedNotification";
import { toShoppingItems } from "@/lib/pantry-ingredients";
import { useShoppingListStore } from "@/stores/shoppingList";
import type { RecipeIngredient } from "@/types/recipe";

// US55 - Add a recipe's missing ingredients to the shopping list with one
// action and tell the user what happened. Repeated additions follow the
// shopping list rule: an unchecked item with the same name and unit gets its
// quantity increased instead of being added twice.
export function useAddMissingIngredients() {
  const shoppingList = useShoppingListStore();
  const notification = useTimedNotification(4000);

  const message = ref("");
  const isError = ref(false);

  function addMissing(missing: RecipeIngredient[]) {
    if (!missing.length) return;

    try {
      const { added, merged } = shoppingList.addMissingIngredients(
        toShoppingItems(missing),
      );

      const parts = [];
      if (added) parts.push(`${added} ${added === 1 ? "ingredient" : "ingredients"} added`);
      if (merged) parts.push(`${merged} already on the list updated`);

      message.value = `Shopping list updated: ${parts.join(", ")}.`;
      isError.value = false;
    } catch {
      message.value = "Could not update the shopping list. Please try again.";
      isError.value = true;
    }

    notification.show();
  }

  return {
    addMissing,
    message,
    isError,
    isMessageVisible: notification.isVisible,
  };
}
