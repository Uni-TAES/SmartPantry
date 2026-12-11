import type { ImportedData } from "@/lib/dataImport";
import type { RecipeCollection } from "@/types/recipeBook";

export type OverwriteResult =
  | { ok: true; data: ImportedData }
  | { ok: false; error: string };

// US62
export type ConflictChoice = "keep-existing" | "use-imported";

// US62
export type MergeCounts = { added: number; skipped: number; updated: number };

// US62
export type MergeSummary = {
  profiles: MergeCounts;
  categories: MergeCounts;
  products: MergeCounts;
  shoppingItems: MergeCounts;
  recipes: MergeCounts;
  collections: MergeCounts;
};

// US62
export type MergeResult = { data: ImportedData; summary: MergeSummary };

type ImportedProduct = ImportedData["pantry"]["products"][number];

export function buildOverwrite(imported: ImportedData): OverwriteResult {
  const { items, activeProfileId } = imported.profiles;

  if (items.length === 0) {
    return { ok: false, error: "The file has no profiles, so nothing was imported." };
  }

  const activeExists = items.some((profile) => profile.id === activeProfileId);
  const fallback = items.find((profile) => profile.isDefault) ?? items[0]!;

  return {
    ok: true,
    data: {
      ...imported,
      profiles: { items, activeProfileId: activeExists ? activeProfileId : fallback.id },
    },
  };
}

// US62
const normalize = (value: string) => value.trim().toLowerCase();

// US62 - Compares two items ignoring their id and the order of their keys.
function contentKey(item: object) {
  return JSON.stringify({ ...item, id: "" }, (_key, value) =>
    value && typeof value === "object" && !Array.isArray(value)
      ? Object.fromEntries(Object.entries(value).sort(([a], [b]) => a.localeCompare(b)))
      : value,
  );
}

// US62 - Adds the new items, and for an item in both keeps the existing one or
// replaces it with the imported one (keeping the existing id).
function mergeByKey<T extends { id: string }>(
  existing: T[],
  incoming: T[],
  keyOf: (item: T) => string,
  choice: ConflictChoice,
) {
  const items = [...existing];
  const usedIds = new Set(existing.map((item) => item.id));
  const idMap = new Map<string, string>();
  const counts: MergeCounts = { added: 0, skipped: 0, updated: 0 };

  for (const item of incoming) {
    const index = items.findIndex((candidate) => keyOf(candidate) === keyOf(item));

    if (index === -1) {
      const id = usedIds.has(item.id) ? crypto.randomUUID() : item.id;

      usedIds.add(id);
      idMap.set(item.id, id);
      items.push({ ...item, id });
      counts.added++;
      continue;
    }

    const match = items[index]!;

    idMap.set(item.id, match.id);

    if (choice === "use-imported" && contentKey(match) !== contentKey(item)) {
      items[index] = { ...item, id: match.id };
      counts.updated++;
    } else {
      counts.skipped++;
    }
  }

  return { items, counts, idMap };
}

// US62 - A collection in both keeps its name and gains the recipes it is missing.
function mergeCollections(existing: RecipeCollection[], incoming: RecipeCollection[]) {
  const items = existing.map((collection) => ({ ...collection, recipeIds: [...collection.recipeIds] }));
  const counts: MergeCounts = { added: 0, skipped: 0, updated: 0 };

  for (const collection of incoming) {
    const match = items.find((candidate) => normalize(candidate.name) === normalize(collection.name));

    if (!match) {
      const id = items.some((candidate) => candidate.id === collection.id)
        ? crypto.randomUUID()
        : collection.id;

      items.push({ ...collection, id, recipeIds: [...collection.recipeIds] });
      counts.added++;
      continue;
    }

    const missing = collection.recipeIds.filter((recipeId) => !match.recipeIds.includes(recipeId));

    if (missing.length === 0) {
      counts.skipped++;
    } else {
      match.recipeIds.push(...missing);
      counts.updated++;
    }
  }

  return { items, counts };
}

// US62 - Category ids differ between devices, so imported products point to
// the category with the same name in the app.
function remapCategory(product: ImportedProduct, idMap: Map<string, string>): ImportedProduct {
  if (product.categoryId === undefined) return product;

  return { ...product, categoryId: idMap.get(product.categoryId) ?? product.categoryId };
}

// US62
const batchKey = (product: { name: string; storage: string; expirationDate: Date | null }) =>
  `${normalize(product.name)}|${normalize(product.storage)}|${product.expirationDate?.getTime() ?? "none"}`;
export function mergeImport(
  current: ImportedData,
  imported: ImportedData,
  choice: ConflictChoice,
): MergeResult {
  const profiles = mergeByKey(
    current.profiles.items,
    imported.profiles.items,
    (profile) => profile.id,
    choice,
  );
  const categories = mergeByKey(
    current.pantry.categories,
    imported.pantry.categories,
    (category) => normalize(category.name),
    choice,
  );
    const products = mergeByKey(
    current.pantry.products,
    imported.pantry.products.map((product) => remapCategory(product, categories.idMap)),
    batchKey,
    choice,
  );
  const shoppingItems = mergeByKey(
    current.shoppingList.items,
    imported.shoppingList.items,
    (item) => `${normalize(item.name)}|${normalize(item.unit)}`,
    choice,
  );
  const recipes = mergeByKey(
    current.recipeBook.recipes,
    imported.recipeBook.recipes,
    (recipe) => recipe.id,
    choice,
  );
  const collections = mergeCollections(
    current.recipeBook.collections,
    imported.recipeBook.collections,
  );

  return {
    data: {
      profiles: {
        items: profiles.items,
        activeProfileId: current.profiles.activeProfileId ?? imported.profiles.activeProfileId,
      },
      pantry: { products: products.items, categories: categories.items },
      shoppingList: { items: shoppingItems.items },
      recipeBook: { recipes: recipes.items, collections: collections.items },
    },
    summary: {
      profiles: profiles.counts,
      categories: categories.counts,
      products: products.counts,
      shoppingItems: shoppingItems.counts,
      recipes: recipes.counts,
      collections: collections.counts,
    },
  };
}
