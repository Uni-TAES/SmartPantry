import { beforeEach, describe, expect, it } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { compressToUTF16 } from 'lz-string';
import { useOfflineRecipeStore } from '../offlineRecipe';
import type { Recipe } from '@/types/recipe';

const createRecipe = (overrides: Partial<Recipe> = {}): Recipe => ({
  id: '42',
  title: 'Pasta with garlic',
  ingredients: [{ name: 'pasta' }, { name: 'garlic' }],
  readyInMinutes: 20,
  servings: 2,
  ...overrides,
});

describe('Offline recipe store', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  it('starts with an empty recipe list', () => {
    const store = useOfflineRecipeStore();

    expect(store.compressedRecipes).toBe('');
    expect(store.getAllRecipes).toEqual([]);
  });

  it('returns undefined when a recipe is not stored', () => {
    const store = useOfflineRecipeStore();

    expect(store.getRecipeById('42')).toBeUndefined();
  });

  it('returns false when checking for a recipe that is not stored', () => {
    const store = useOfflineRecipeStore();

    expect(store.hasRecipe('42')).toBe(false);
  });

  it('saves a recipe', () => {
    const store = useOfflineRecipeStore();
    const recipe = createRecipe();

    store.saveRecipe(recipe);

    expect(store.getAllRecipes).toEqual([recipe]);
    expect(store.getRecipeById('42')).toEqual(recipe);
    expect(store.hasRecipe('42')).toBe(true);
  });

  it('saves multiple recipes', () => {
    const store = useOfflineRecipeStore();
    const firstRecipe = createRecipe();
    const secondRecipe = createRecipe({
      id: '43',
      title: 'Vegetable soup',
    });

    store.saveRecipe(firstRecipe);
    store.saveRecipe(secondRecipe);

    expect(store.getAllRecipes).toEqual([firstRecipe, secondRecipe]);
    expect(store.hasRecipe('42')).toBe(true);
    expect(store.hasRecipe('43')).toBe(true);
  });

  it('updates an existing recipe instead of creating a duplicate', () => {
    const store = useOfflineRecipeStore();
    const recipe = createRecipe();

    const updatedRecipe = createRecipe({
      title: 'Updated pasta recipe',
      readyInMinutes: 30,
    });

    store.saveRecipe(recipe);
    store.saveRecipe(updatedRecipe);

    expect(store.getAllRecipes).toHaveLength(1);
    expect(store.getRecipeById('42')).toEqual(updatedRecipe);
  });

  it('removes a recipe by its ID', () => {
    const store = useOfflineRecipeStore();
    const firstRecipe = createRecipe();
    const secondRecipe = createRecipe({
      id: '43',
      title: 'Vegetable soup',
    });

    store.saveRecipe(firstRecipe);
    store.saveRecipe(secondRecipe);
    store.removeRecipe('42');

    expect(store.getAllRecipes).toEqual([secondRecipe]);
    expect(store.getRecipeById('42')).toBeUndefined();
    expect(store.hasRecipe('42')).toBe(false);
    expect(store.hasRecipe('43')).toBe(true);
  });

  it('clears the compressed state when removing the last recipe', () => {
    const store = useOfflineRecipeStore();

    store.saveRecipe(createRecipe());
    store.removeRecipe('42');

    expect(store.compressedRecipes).toBe('');
    expect(store.getAllRecipes).toEqual([]);
  });

  it('does not change the stored recipes when removing an unknown ID', () => {
    const store = useOfflineRecipeStore();
    const recipe = createRecipe();

    store.saveRecipe(recipe);
    store.removeRecipe('999');

    expect(store.getAllRecipes).toEqual([recipe]);
  });

  it('clears all stored recipes', () => {
    const store = useOfflineRecipeStore();

    store.saveRecipe(createRecipe());
    store.saveRecipe(createRecipe({ id: '43' }));

    store.clearRecipes();

    expect(store.compressedRecipes).toBe('');
    expect(store.getAllRecipes).toEqual([]);
    expect(store.hasRecipe('42')).toBe(false);
    expect(store.hasRecipe('43')).toBe(false);
  });

  it('returns undefined when the compressed state cannot be decompressed', () => {
    const store = useOfflineRecipeStore();

    store.compressedRecipes = 'invalid compressed data';

    expect(store.getRecipeById('42')).toBeUndefined();
    expect(store.getAllRecipes).toEqual([]);
    expect(store.hasRecipe('42')).toBe(false);
  });
  it('ignores null entries when retrieving a recipe by ID', () => {
    const store = useOfflineRecipeStore();
    const recipe = createRecipe();

    store.compressedRecipes = compressToUTF16(
      JSON.stringify([null, recipe]),
    );

    expect(store.getRecipeById('42')).toEqual(recipe);
  });
});