
import { nextTick, createApp } from 'vue';
import { beforeEach, describe, expect, it } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import piniaPluginPersistedstate from 'pinia-plugin-persistedstate';
import { useRecipeBookStore } from '../recipeBook';
import type { Recipe } from '@/types/recipe';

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
  instructions: 'Cook the pasta and prepare the sauce.',
  preparationCount: 0,
  extendedIngredients: [
    {
      id: 1001,
      name: 'butter',
      original: '1 tbsp butter',
    },
  ],
  ...overrides,
});

describe('Recipe Book Store', () => {
  let pinia: ReturnType<typeof createTestPinia>;

  beforeEach(() => {
    localStorage.clear();
    pinia = createTestPinia();
  });

  describe('initial state', () => {
    it('should initialize with an empty recipe book', () => {
      const store = useRecipeBookStore(pinia);

      expect(store.recipes).toEqual([]);
    });
  });

  describe('saving recipes', () => {
    it('should save a recipe using its Spoonacular ID', () => {
      const store = useRecipeBookStore(pinia);
      const recipe = createRecipe();

      store.saveRecipe(recipe);

      expect(store.recipes).toHaveLength(1);
      expect(store.recipes[0]).toEqual(recipe);
    });

    it('should allow saving multiple recipes', () => {
      const store = useRecipeBookStore(pinia);

      const firstRecipe = createRecipe();
      const secondRecipe = createRecipe({
        id: '715538',
        title: 'Bruschetta Style Pork Chops',
      });

      store.saveRecipe(firstRecipe);
      store.saveRecipe(secondRecipe);

      expect(store.recipes).toHaveLength(2);
      expect(store.recipes).toContainEqual(firstRecipe);
      expect(store.recipes).toContainEqual(secondRecipe);
    });

    it('should not save duplicate recipes', () => {
      const store = useRecipeBookStore(pinia);
      const recipe = createRecipe();

      store.saveRecipe(recipe);
      store.saveRecipe(recipe);

      expect(store.recipes).toHaveLength(1);
    });
  });

  describe('retrieving recipes', () => {
    it('should retrieve a saved recipe by its Spoonacular ID', () => {
      const store = useRecipeBookStore(pinia);
      const recipe = createRecipe();

      store.saveRecipe(recipe);

      expect(store.getRecipeById(recipe.id)).toEqual(recipe);
    });

    it('should return undefined when a recipe is not found', () => {
      const store = useRecipeBookStore(pinia);

      expect(store.getRecipeById('999999')).toBeUndefined();
    });
  });

  describe('removing recipes', () => {
    it('should remove a saved recipe by its Spoonacular ID', () => {
      const store = useRecipeBookStore(pinia);
      const recipe = createRecipe();

      store.saveRecipe(recipe);
      store.removeRecipe(recipe.id);

      expect(store.recipes).toHaveLength(0);
    });

    it('should not affect other recipes when removing one', () => {
      const store = useRecipeBookStore(pinia);

      const firstRecipe = createRecipe();
      const secondRecipe = createRecipe({
        id: '715538',
        title: 'Bruschetta Style Pork Chops',
      });

      store.saveRecipe(firstRecipe);
      store.saveRecipe(secondRecipe);

      store.removeRecipe(firstRecipe.id);

      expect(store.recipes).toHaveLength(1);
      expect(store.recipes[0]).toEqual(secondRecipe);
    });

    it('should handle removing a recipe that does not exist', () => {
      const store = useRecipeBookStore(pinia);

      expect(() => store.removeRecipe('999999')).not.toThrow();
      expect(store.recipes).toHaveLength(0);
    });
  });

  describe('persistence', () => {
    it('should persist saved recipes across store recreation', async () => {
      const recipe = createRecipe();

      const firstStore = useRecipeBookStore(pinia);
      firstStore.saveRecipe(recipe);

      await nextTick();

      const secondPinia = createTestPinia();
      const secondStore = useRecipeBookStore(secondPinia);

      expect(secondStore.recipes).toEqual([recipe]);
    });

    it('should persist multiple recipes across store recreation', async () => {
      const firstStore = useRecipeBookStore(pinia);

      const firstRecipe = createRecipe();
      const secondRecipe = createRecipe({
        id: '715538',
        title: 'Bruschetta Style Pork Chops',
      });

      firstStore.saveRecipe(firstRecipe);
      firstStore.saveRecipe(secondRecipe);

      await nextTick();

      const secondPinia = createTestPinia();
      const restoredStore = useRecipeBookStore(secondPinia);

      expect(restoredStore.recipes).toHaveLength(2);
      expect(restoredStore.recipes).toContainEqual(firstRecipe);
      expect(restoredStore.recipes).toContainEqual(secondRecipe);
    });

    it('should persist recipe removals across store recreation', () => {
      const store = useRecipeBookStore(pinia);
      const recipe = createRecipe();

      store.saveRecipe(recipe);
      store.removeRecipe(recipe.id);

      const secondPinia = createTestPinia();
      const restoredStore = useRecipeBookStore(secondPinia);

      expect(restoredStore.recipes).toHaveLength(0);
    });

    it('should initialize with an empty recipe book when no persisted data exists', () => {
      const store = useRecipeBookStore(pinia);

      expect(store.recipes).toEqual([]);
    });

    it('should persist preparation count across store recreation', async () => {
      const store = useRecipeBookStore(pinia);
      const recipe = createRecipe();

      store.saveRecipe(recipe);
      store.markAsPrepared(recipe.id);
      store.markAsPrepared(recipe.id);

      await nextTick();

      const secondPinia = createTestPinia();
      const restoredStore = useRecipeBookStore(secondPinia);

      expect(restoredStore.recipes[0].preparationCount).toBe(2);
    });
  });

  describe('preparation tracking', () => {
    it('should initialize preparation count to zero when saving a recipe', () => {
      const store = useRecipeBookStore(pinia);
      const recipe = createRecipe();

      store.saveRecipe(recipe);

      expect(store.recipes[0].preparationCount).toBe(0);
    });

    it('should increment preparation count when marking a recipe as prepared', () => {
      const store = useRecipeBookStore(pinia);
      const recipe = createRecipe();

      store.saveRecipe(recipe);
      store.markAsPrepared(recipe.id);

      expect(store.recipes[0].preparationCount).toBe(1);
    });

    it('should increment preparation count multiple times', () => {
      const store = useRecipeBookStore(pinia);
      const recipe = createRecipe();

      store.saveRecipe(recipe);
      store.markAsPrepared(recipe.id);
      store.markAsPrepared(recipe.id);
      store.markAsPrepared(recipe.id);

      expect(store.recipes[0].preparationCount).toBe(3);
    });

    it('should do nothing when marking an unknown recipe as prepared', () => {
      const store = useRecipeBookStore(pinia);

      expect(() => store.markAsPrepared('unknown')).not.toThrow();
      expect(store.recipes).toHaveLength(0);
    });

    it('should preserve preparation count when saving an existing recipe again', () => {
      const store = useRecipeBookStore(pinia);
      const recipe = createRecipe();

      store.saveRecipe(recipe);
      store.markAsPrepared(recipe.id);
      store.markAsPrepared(recipe.id);

      store.saveRecipe(recipe);

      expect(store.recipes).toHaveLength(1);
      expect(store.recipes[0].preparationCount).toBe(2);
    });
  });
});
