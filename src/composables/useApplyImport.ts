import { usePantryStore } from "@/stores/pantry";
import { useProfileStore } from "@/stores/profile";
import { useRecipeBookStore } from "@/stores/recipeBook";
import { useShoppingListStore } from "@/stores/shoppingList";
import type { ImportedData } from "@/lib/dataImport";
import {
  buildOverwrite,
  mergeImport,
  type ConflictChoice,
  type MergeSummary,
} from "@/lib/dataImportApply";

export type ApplyResult = { ok: true } | { ok: false; error: string };

export function useApplyImport() {
  const profileStore = useProfileStore();
  const pantryStore = usePantryStore();
  const shoppingStore = useShoppingListStore();
  const recipeBookStore = useRecipeBookStore();

  // US62 - The current state of the stores, in the same shape as the file.
  function currentData(): ImportedData {
    return {
      profiles: { items: profileStore.profiles, activeProfileId: profileStore.activeProfileId },
      pantry: { products: pantryStore.products, categories: pantryStore.categories },
      shoppingList: { items: shoppingStore.items },
      recipeBook: { recipes: recipeBookStore.recipes, collections: recipeBookStore.collections },
    };
  }

  function writeToStores({ profiles, pantry, shoppingList, recipeBook }: ImportedData) {
    profileStore.$patch({ profiles: profiles.items, activeProfileId: profiles.activeProfileId });
    pantryStore.$patch({ products: pantry.products, categories: pantry.categories });
    shoppingStore.$patch({ items: shoppingList.items });
    recipeBookStore.$patch({ recipes: recipeBook.recipes, collections: recipeBook.collections });
  }

  function overwrite(imported: ImportedData): ApplyResult {
    const result = buildOverwrite(imported);

    if (!result.ok) return result;

    writeToStores(result.data);

    return { ok: true };
  }

  // US62
  function merge(imported: ImportedData, choice: ConflictChoice): MergeSummary {
    const { data, summary } = mergeImport(currentData(), imported, choice);

    writeToStores(data);

    return summary;
  }

  return { overwrite, merge };
}
