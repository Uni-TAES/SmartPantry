
import { nextTick, createApp } from 'vue';
import { beforeEach, describe, expect, it } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import piniaPluginPersistedstate from 'pinia-plugin-persistedstate';
import { useRecipeBookStore } from '../recipeBook';
import type { Recipe } from '@/types/recipe';


const { getByIdMock } = vi.hoisted(() => ({
  getByIdMock: vi.fn<RecipeProvider["getById"]>(),
}));

vi.mock("@/adapters/recipes/spoonacular/spoonacular.adapter", () => ({
  createSpoonacularAdapter: () => ({
    getById: getByIdMock,
    search: vi.fn<() => void>(),
  }),
}));

const createTestPinia = () => {
  const pinia = createPinia();

  const app = createApp({});
  app.use(pinia);
  pinia.use(piniaPluginPersistedstate);

  setActivePinia(pinia);

  return pinia;
};

const createRecipe = (overrides: Partial<Recipe> = {}): Recipe => ({
  id: '716429',
  title: 'Pasta with Garlic, Scallions, Cauliflower & Breadcrumbs',
  image: 'https://example.com/recipe.jpg',
  summary: 'A delicious pasta recipe.',
  ingredients: [
    {
      id: 1001,
      name: 'butter',
      amount: 1,
      unit: 'tbsp',
    },
  ],
  ...overrides,
});

describe('Recipe Book Collections', () => {
  let pinia: ReturnType<typeof createTestPinia>;

  beforeEach(() => {
    localStorage.clear();
    pinia = createTestPinia();

    getByIdMock.mockReset();
    getByIdMock.mockImplementation(async (id: string) =>
      createRecipe({ id }),
    );
  });
  describe('initial state', () => {
    it('should initialize with an empty collections list', () => {
      const store = useRecipeBookStore(pinia);

      expect(store.collections).toEqual([]);
    });
  });

  describe('creating collections', () => {
    it('should create a collection with an empty recipe list', () => {
      const store = useRecipeBookStore(pinia);

      const collection = store.createCollection('Quick Meals');

      expect(collection).toEqual({
        id: expect.any(String),
        name: 'Quick Meals',
        recipeIds: [],
      });
      expect(store.collections).toContainEqual(collection);
    });

    it('should trim whitespace from collection names', () => {
      const store = useRecipeBookStore(pinia);

      const collection = store.createCollection('  Quick Meals  ');

      expect(collection.name).toBe('Quick Meals');
    });

    it('should reject empty collection names', () => {
      const store = useRecipeBookStore(pinia);

      expect(() => store.createCollection('')).toThrow(
        "Collection name cannot be empty."
      );
      expect(() => store.createCollection('   ')).toThrow('Collection name cannot be empty.');
      expect(store.collections).toHaveLength(0);
    });

    it('should reject duplicate collection names regardless of case', () => {
      const store = useRecipeBookStore(pinia);

      store.createCollection('Quick Meals');

      expect(() => store.createCollection('quick meals')).toThrow('A collection with this name already exists.');
      expect(() => store.createCollection(' QUICK MEALS ')).toThrow('A collection with this name already exists.');
      expect(store.collections).toHaveLength(1);
    });

    it('should allow collections with different names', () => {
      const store = useRecipeBookStore(pinia);

      store.createCollection('Quick Meals');
      store.createCollection('Desserts');

      expect(store.collections).toHaveLength(2);
    });
  });

  describe('renaming collections', () => {
    it('should rename an existing collection', () => {
      const store = useRecipeBookStore(pinia);
      const collection = store.createCollection('Quick Meals');

      store.renameCollection(collection.id, 'Weeknight Meals');

      expect(store.collections[0].name).toBe('Weeknight Meals');
    });

    it('should trim whitespace when renaming a collection', () => {
      const store = useRecipeBookStore(pinia);
      const collection = store.createCollection('Quick Meals');

      store.renameCollection(collection.id, '  Weeknight Meals  ');

      expect(store.collections[0].name).toBe('Weeknight Meals');
    });

    it('should reject empty names when renaming', () => {
      const store = useRecipeBookStore(pinia);
      const collection = store.createCollection('Quick Meals');

      expect(() => store.renameCollection(collection.id, '   ')).toThrow('Collection name cannot be empty.');
      expect(store.collections[0].name).toBe('Quick Meals');
    });

    it('should reject a name already used by another collection', () => {
      const store = useRecipeBookStore(pinia);
      const first = store.createCollection('Quick Meals');
      store.createCollection('Desserts');

      expect(() => store.renameCollection(first.id, 'desserts')).toThrow('A collection with this name already exists.');
      expect(store.collections[0].name).toBe('Quick Meals');
    });

    it('should allow renaming a collection to its existing name', () => {
      const store = useRecipeBookStore(pinia);
      const collection = store.createCollection('Quick Meals');

      expect(() => {
        store.renameCollection(collection.id, 'Quick Meals');
      }).not.toThrow();
    });

    it('should handle renaming an unknown collection', () => {
      const store = useRecipeBookStore(pinia);

      expect(() => {
        store.renameCollection('unknown', 'New Name');
      }).not.toThrow();

      expect(store.collections).toHaveLength(0);
    });
  });

  describe('deleting collections', () => {
    it('should delete an existing collection', () => {
      const store = useRecipeBookStore(pinia);
      const collection = store.createCollection('Quick Meals');

      store.deleteCollection(collection.id);

      expect(store.collections).toHaveLength(0);
    });

    it('should not delete recipes when deleting a collection', async () => {
      const store = useRecipeBookStore(pinia);
      const recipe = createRecipe();
      const collection = store.createCollection('Quick Meals');

      await store.saveRecipe(recipe);
      store.addRecipeToCollection(collection.id, recipe.id);
      store.deleteCollection(collection.id);

      expect(store.recipes).toHaveLength(1);
    });

    it('should handle deleting an unknown collection', () => {
      const store = useRecipeBookStore(pinia);

      expect(() => store.deleteCollection('unknown')).not.toThrow();
      expect(store.collections).toHaveLength(0);
    });
  });

  describe('adding recipes to collections', () => {
    it('should add a saved recipe to a collection', async () => {
      const store = useRecipeBookStore(pinia);
      const recipe = createRecipe();
      const collection = store.createCollection('Quick Meals');

      await store.saveRecipe(recipe);
      store.addRecipeToCollection(collection.id, recipe.id);

      expect(collection.recipeIds).toContain(recipe.id);
    });

    it('should not add the same recipe twice to a collection', async () => {
      const store = useRecipeBookStore(pinia);
      const recipe = createRecipe();
      const collection = store.createCollection('Quick Meals');

      await store.saveRecipe(recipe);
      store.addRecipeToCollection(collection.id, recipe.id);
      store.addRecipeToCollection(collection.id, recipe.id);

      expect(collection.recipeIds).toEqual([recipe.id]);
    });

    it('should allow a recipe to belong to multiple collections', async () => {
      const store = useRecipeBookStore(pinia);
      const recipe = createRecipe();
      const first = store.createCollection('Quick Meals');
      const second = store.createCollection('Meal Prep');

      await store.saveRecipe(recipe);
      store.addRecipeToCollection(first.id, recipe.id);
      store.addRecipeToCollection(second.id, recipe.id);

      expect(first.recipeIds).toContain(recipe.id);
      expect(second.recipeIds).toContain(recipe.id);
    });

    it('should reject adding a recipe that is not saved', () => {
      const store = useRecipeBookStore(pinia);
      const collection = store.createCollection('Quick Meals');

      expect(() => {
        store.addRecipeToCollection(collection.id, 'unknown');
      }).toThrow('Recipe must be saved before adding it to a collection.');

      expect(collection.recipeIds).toHaveLength(0);
    });

    it('should handle an unknown collection', async () => {
      const store = useRecipeBookStore(pinia);
      const recipe = createRecipe();

      await store.saveRecipe(recipe);

      expect(() => {
        store.addRecipeToCollection('unknown', recipe.id);
      }).not.toThrow();
    });
  });

  describe('removing recipes from collections', () => {
    it('should remove a recipe from a collection without deleting it', async () => {
      const store = useRecipeBookStore(pinia);
      const recipe = createRecipe();
      const collection = store.createCollection('Quick Meals');

      await store.saveRecipe(recipe);
      store.addRecipeToCollection(collection.id, recipe.id);
      store.removeRecipeFromCollection(collection.id, recipe.id);

      expect(collection.recipeIds).not.toContain(recipe.id);
      expect(store.getRecipeById(recipe.id)).toBeDefined();
    });

    it('should handle removing a recipe that is not in the collection', () => {
      const store = useRecipeBookStore(pinia);
      const collection = store.createCollection('Quick Meals');

      expect(() => {
        store.removeRecipeFromCollection(collection.id, 'unknown');
      }).not.toThrow();

      expect(collection.recipeIds).toHaveLength(0);
    });

    it('should handle removing from an unknown collection', () => {
      const store = useRecipeBookStore(pinia);

      expect(() => {
        store.removeRecipeFromCollection('unknown', 'recipe-1');
      }).not.toThrow();
    });
  });

  describe('recipe and collection integrity', () => {
    it('should remove a recipe from all collections when deleting it', async () => {
      const store = useRecipeBookStore(pinia);
      const recipe = createRecipe();
      const first = store.createCollection('Quick Meals');
      const second = store.createCollection('Meal Prep');

      await store.saveRecipe(recipe);
      store.addRecipeToCollection(first.id, recipe.id);
      store.addRecipeToCollection(second.id, recipe.id);

      store.removeRecipe(recipe.id);

      expect(store.getRecipeById(recipe.id)).toBeUndefined();
      expect(first.recipeIds).not.toContain(recipe.id);
      expect(second.recipeIds).not.toContain(recipe.id);
    });
  });

  describe('persistence', () => {
    it('should persist collections across store recreation', async () => {
      const store = useRecipeBookStore(pinia);

      store.createCollection('Quick Meals');
      store.createCollection('Desserts');

      await nextTick();

      const restoredStore = useRecipeBookStore(createTestPinia());

      expect(restoredStore.collections.map(({ name }) => name)).toEqual([
        'Quick Meals',
        'Desserts',
      ]);
    });

    it('should persist recipe memberships across store recreation', async () => {
      const store = useRecipeBookStore(pinia);
      const recipe = createRecipe();
      const collection = store.createCollection('Quick Meals');

      await store.saveRecipe(recipe);
      store.addRecipeToCollection(collection.id, recipe.id);

      await nextTick();

      const restoredStore = useRecipeBookStore(createTestPinia());

      expect(restoredStore.collections[0].recipeIds).toEqual([recipe.id]);
      expect(restoredStore.recipes).toHaveLength(1);
    });
  });
});
