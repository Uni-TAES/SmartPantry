import type { HouseholdProfile } from "@/stores/profile";
import type { Category } from "@/stores/pantry";
import type { ShoppingItem } from "@/stores/shoppingList";
import type { Product } from "@/schemas/product";
import type { RecipeBook } from "@/types/recipeBook";

export const EXPORT_SCHEMA = "smartpantry-export";
export const EXPORT_VERSION = 1;

export interface ExportSources {
  profiles: HouseholdProfile[];
  activeProfileId: string | null;
  products: Product[];
  categories: Category[];
  shoppingItems: ShoppingItem[];
  recipeBook: RecipeBook;
}

export function buildExport(sources: ExportSources, now = new Date()) {
  return {
    schema: EXPORT_SCHEMA,
    version: EXPORT_VERSION,
    exportedAt: now.toISOString(),
    data: {
      profiles: { items: sources.profiles, activeProfileId: sources.activeProfileId },
      pantry: { products: sources.products, categories: sources.categories },
      shoppingList: { items: sources.shoppingItems },
      recipeBook: {
        recipes: sources.recipeBook.recipes,
        collections: sources.recipeBook.collections,
      },
    },
  };
}

export function exportFileName(now = new Date()) {
  return `smartpantry-export-${now.toISOString().slice(0, 10)}.json`;
}

export function downloadJson(fileName: string, payload: unknown) {
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export type ShareResult = "shared" | "cancelled" | "unsupported";

function isTouchDevice() {
  return window.matchMedia?.("(pointer: coarse)").matches ?? false;
}

export async function shareJson(fileName: string, payload: unknown): Promise<ShareResult> {
  if (!isTouchDevice() || typeof navigator.canShare !== "function") return "unsupported";

  const file = new File([JSON.stringify(payload, null, 2)], fileName, { type: "application/json" });
  if (!navigator.canShare({ files: [file] })) return "unsupported";

  try {
    await navigator.share({ files: [file], title: "SmartPantry export" });
    return "shared";
  } catch (error) {
    // AbortError is what the browser throws when the user closes the share sheet.
    if (error instanceof DOMException && error.name === "AbortError") return "cancelled";
    throw error;
  }
}
