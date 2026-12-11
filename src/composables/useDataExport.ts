import { ref } from "vue";
import { useProfileStore } from "@/stores/profile";
import { usePantryStore } from "@/stores/pantry";
import { useShoppingListStore } from "@/stores/shoppingList";
import { buildExport, downloadJson, exportFileName, shareJson } from "@/lib/dataExport";
import { useRecipeBookStore } from "@/stores/recipeBook";

export function useDataExport() {
  const profileStore = useProfileStore();
  const pantryStore = usePantryStore();
  const shoppingStore = useShoppingListStore();
  const recipeBookStore = useRecipeBookStore();

  const status = ref<"idle" | "success" | "error">("idle");
  const message = ref("");

  async function exportData() {
    status.value = "idle";
    message.value = "";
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
      const fileName = exportFileName();
      const result = await shareJson(fileName, payload);
      if (result === "cancelled") return;
      if (result === "unsupported") downloadJson(fileName, payload);
      status.value = "success";
      message.value = "Your data was exported successfully.";
    } catch {
      status.value = "error";
      message.value = "Could not export your data. Please try again.";
    }
  }

  return { status, message, exportData };
}