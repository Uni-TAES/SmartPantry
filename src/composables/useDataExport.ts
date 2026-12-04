import { ref } from "vue";
import { useProfileStore } from "@/stores/profile";
import { usePantryStore } from "@/stores/pantry";
import { useShoppingListStore } from "@/stores/shoppingList";
import { buildExport, downloadJson, exportFileName } from "@/lib/dataExport";
import { useRecipeBookStore } from "@/stores/recipeBook";

export function useDataExport() {
  const profileStore = useProfileStore();
  const pantryStore = usePantryStore();
  const shoppingStore = useShoppingListStore();
  const recipeBookStore = useRecipeBookStore();

  const status = ref<"idle" | "success" | "error">("idle");
  const message = ref("");

  function exportData() {
    try {
      const payload = buildExport({
        profiles: profileStore.profiles,
        activeProfileId: profileStore.activeProfileId,
        products: pantryStore.products,
        categories: pantryStore.categories,
        shoppingItems: shoppingStore.items,
        recipeBook: {
          recipes: recipeBookStore.recipes,
          collections: recipeBookStore.collections,
        },
      });
      downloadJson(exportFileName(), payload);
      status.value = "success";
      message.value = "Your data was exported successfully.";
    } catch {
      status.value = "error";
      message.value = "Could not export your data. Please try again.";
    }
  }

  return { status, message, exportData };
}