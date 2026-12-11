import { nextTick, createApp } from 'vue';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import piniaPluginPersistedstate from 'pinia-plugin-persistedstate';
import type { RecipeProvider } from '@/adapters/recipes/recipe-provider';
import type { Recipe } from '@/types/recipe';
import { useRecipeBookStore } from '../recipeBook';
import { useOfflineRecipeStore } from '../offlineRecipe';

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

const recipeFixtures = new Map<string, Recipe>();


const createRecipe = (overrides: Partial<Recipe> = {}): Recipe => {
  const recipe: Recipe = {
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
  };

  recipeFixtures.set(recipe.id, recipe);

  return recipe;
};

describe('Recipe Book Store', () => {
  let pinia: ReturnType<typeof createTestPinia>;

  beforeEach(() => {
    localStorage.clear();
    pinia = createTestPinia();

    recipeFixtures.clear();

    getByIdMock.mockReset();
    getByIdMock.mockImplementation(async (id: string) => {
      const recipe = recipeFixtures.get(id);

      if (!recipe) {
        throw new Error(`Unexpected recipe ID: ${id}`);
      }

      return recipe;
    });
  });

  describe('initial state', () => {
    it('should initialize with an empty recipe book', () => {
      const store = useRecipeBookStore(pinia);

      expect(store.recipes).toEqual([]);
    });
  });

  describe('saving recipes', () => {
    it('should save a recipe using its Spoonacular ID', async () => {
      const store = useRecipeBookStore(pinia);
      const recipe = createRecipe();

      await store.saveRecipe(recipe);

      expect(store.recipes).toHaveLength(1);
      expect(store.recipes[0]).toEqual(recipe);
    });

    it('saves an AI-generated recipe directly without calling Spoonacular', async () => {
      const store = useRecipeBookStore(pinia);
      const recipe = createRecipe({
        id: 'ai:generated-123',
        source: 'ai',
        ingredients: [
          {
            name: 'Rice',
            amount: 150,
            unit: 'g',
          },
        ],
        steps: [
          {
            number: 1,
            instruction: 'Cook the rice.',
            ingredients: [],
          },
        ],
      });

      await store.saveRecipe(recipe);

      expect(store.recipes).toHaveLength(1);
      expect(store.recipes[0]).toMatchObject({
        id: 'ai:generated-123',
        source: 'ai',
        title: recipe.title,
        preparationCount: 0,
      });

      expect(getByIdMock).not.toHaveBeenCalled();
    });

    it('stores saved AI recipes in offline storage', async () => {
      const store = useRecipeBookStore(pinia);
      const recipe = createRecipe({
        id: 'ai:generated-123',
        source: 'ai',
        steps: [
          {
            number: 1,
            instruction: 'Cook the rice.',
            ingredients: [],
          },
        ],
      });

      await store.saveRecipe(recipe);

      const offlineStore = useOfflineRecipeStore(pinia);

      expect(offlineStore.getRecipeById(recipe.id)).toEqual(recipe);
    });

    it('removes AI recipes from offline storage when unsaved', async () => {
      const store = useRecipeBookStore(pinia);
      const recipe = createRecipe({
        id: 'ai:generated-123',
        source: 'ai',
      });

      await store.saveRecipe(recipe);

      store.removeRecipe(recipe.id);

      const offlineStore = useOfflineRecipeStore(pinia);

      expect(store.getRecipeById(recipe.id)).toBeUndefined();
      expect(offlineStore.getRecipeById(recipe.id)).toBeUndefined();
    });

    it('should allow saving multiple recipes', async () => {
      const store = useRecipeBookStore(pinia);

      const firstRecipe = createRecipe();
      const secondRecipe = createRecipe({
        id: '715538',
        title: 'Bruschetta Style Pork Chops',
      });

      await store.saveRecipe(firstRecipe);
      await store.saveRecipe(secondRecipe);

      expect(store.recipes).toHaveLength(2);
      expect(store.recipes).toContainEqual(firstRecipe);
      expect(store.recipes).toContainEqual(secondRecipe);
    });

    it('should not save duplicate recipes', async () => {
      const store = useRecipeBookStore(pinia);
      const recipe = createRecipe();

      await store.saveRecipe(recipe);
      await store.saveRecipe(recipe);

      expect(store.recipes).toHaveLength(1);
    });
  });

  describe('retrieving recipes', () => {
    it('should retrieve a saved recipe by its Spoonacular ID', async () => {
      const store = useRecipeBookStore(pinia);
      const recipe = createRecipe();

      await store.saveRecipe(recipe);

      expect(store.getRecipeById(recipe.id)).toEqual(recipe);
    });

    it('should return undefined when a recipe is not found', () => {
      const store = useRecipeBookStore(pinia);

      expect(store.getRecipeById('999999')).toBeUndefined();
    });
  });

  describe('removing recipes', () => {
    it('should remove a saved recipe by its Spoonacular ID', async () => {
      const store = useRecipeBookStore(pinia);
      const recipe = createRecipe();

      await store.saveRecipe(recipe);
      store.removeRecipe(recipe.id);

      expect(store.recipes).toHaveLength(0);
    });

    it('should not affect other recipes when removing one', async () => {
      const store = useRecipeBookStore(pinia);

      const firstRecipe = createRecipe();
      const secondRecipe = createRecipe({
        id: '715538',
        title: 'Bruschetta Style Pork Chops',
      });

      await store.saveRecipe(firstRecipe);
      await store.saveRecipe(secondRecipe);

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
      await firstStore.saveRecipe(recipe);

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

      await firstStore.saveRecipe(firstRecipe);
      await firstStore.saveRecipe(secondRecipe);

      await nextTick();

      const secondPinia = createTestPinia();
      const restoredStore = useRecipeBookStore(secondPinia);

      expect(restoredStore.recipes).toHaveLength(2);
      expect(restoredStore.recipes).toContainEqual(firstRecipe);
      expect(restoredStore.recipes).toContainEqual(secondRecipe);
    });

    it('should persist recipe removals across store recreation', async () => {
      const store = useRecipeBookStore(pinia);
      const recipe = createRecipe();

      await store.saveRecipe(recipe);
      store.removeRecipe(recipe.id);
      await nextTick();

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

      await store.saveRecipe(recipe);
      store.markAsPrepared(recipe.id);
      store.markAsPrepared(recipe.id);

      await nextTick();

      const secondPinia = createTestPinia();
      const restoredStore = useRecipeBookStore(secondPinia);

      expect(restoredStore.recipes[0].preparationCount).toBe(2);
    });
  });

  describe('preparation tracking', () => {
    it('should initialize preparation count to zero when saving a recipe', async () => {
      const store = useRecipeBookStore(pinia);
      const recipe = createRecipe();

      await store.saveRecipe(recipe);

      expect(store.recipes[0].preparationCount).toBe(0);
    });

    it('should increment preparation count when marking a recipe as prepared', async () => {
      const store = useRecipeBookStore(pinia);
      const recipe = createRecipe();

      await store.saveRecipe(recipe);
      store.markAsPrepared(recipe.id);

      expect(store.recipes[0].preparationCount).toBe(1);
    });

    it('should increment preparation count multiple times', async () => {
      const store = useRecipeBookStore(pinia);
      const recipe = createRecipe();

      await store.saveRecipe(recipe);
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

    it('should preserve preparation count when saving an existing recipe again', async () => {
      const store = useRecipeBookStore(pinia);
      const recipe = createRecipe();

      await store.saveRecipe(recipe);
      store.markAsPrepared(recipe.id);
      store.markAsPrepared(recipe.id);

      await store.saveRecipe(recipe);

      expect(store.recipes).toHaveLength(1);
      expect(store.recipes[0].preparationCount).toBe(2);
    });
  });
});
