import { usePantryStore } from "@/stores/pantry";
import { useProfileStore } from "@/stores/profile";
import { useRecipeBookStore } from "@/stores/recipeBook";
import { useShoppingListStore } from "@/stores/shoppingList";
import type { ImportedData } from "@/lib/dataImport";
import { buildOverwrite } from "@/lib/dataImportApply";

export type ApplyResult = { ok: true } | { ok: false; error: string };

export function useApplyImport() {
  const profileStore = useProfileStore();
  const pantryStore = usePantryStore();
  const shoppingStore = useShoppingListStore();
  const recipeBookStore = useRecipeBookStore();

  function overwrite(imported: ImportedData): ApplyResult {
    const result = buildOverwrite(imported);

    if (!result.ok) return result;

    const { profiles, pantry, shoppingList, recipeBook } = result.data;

    profileStore.$patch({ profiles: profiles.items, activeProfileId: profiles.activeProfileId });
    pantryStore.$patch({ products: pantry.products, categories: pantry.categories });
    shoppingStore.$patch({ items: shoppingList.items });
    recipeBookStore.$patch({ recipes: recipeBook.recipes, collections: recipeBook.collections });

    return { ok: true };
  }

  return { overwrite };
}
