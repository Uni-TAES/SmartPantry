import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Recipe } from '@/types/recipe';

const {
  getByIdMock,
  offlineStoreMock,
  recipeBookStoreMock,
} = vi.hoisted(() => ({
  getByIdMock: vi.fn<() => void>(),
  offlineStoreMock: {
    getRecipeById: vi.fn<() => void>(),
    saveRecipe: vi.fn<() => void>(),
  },
  recipeBookStoreMock: {
    getRecipeById: vi.fn<() => void>(),
  },
}));

vi.mock('@/adapters/recipes', () => ({
  getRecipeProvider: () => ({
    getById: getByIdMock,
  }),
}));

vi.mock('@/stores/offlineRecipe', () => ({
  useOfflineRecipeStore: () => offlineStoreMock,
}));

vi.mock('@/stores/recipeBook', () => ({
  useRecipeBookStore: () => recipeBookStoreMock,
}));

import { getRecipeById } from '../recipe-repository';

const createRecipe = (overrides: Partial<Recipe> = {}): Recipe => ({
  id: '42',
  title: 'Pasta with garlic',
  ingredients: [{ name: 'pasta' }, { name: 'garlic' }],
  readyInMinutes: 20,
  servings: 2,
  ...overrides,
});

describe('Recipe repository', () => {
  beforeEach(() => {
    vi.clearAllMocks();

    offlineStoreMock.getRecipeById.mockReturnValue(undefined);
    recipeBookStoreMock.getRecipeById.mockReturnValue(undefined);
  });

  it('returns a generated recipe from the recipe book without calling Spoonacular', async () => {
    const recipe = createRecipe({
      id: 'generated-123',
      source: 'ai',
    });

    recipeBookStoreMock.getRecipeById.mockReturnValue(recipe);

    const result = await getRecipeById('generated-123');

    expect(result).toEqual(recipe);
    expect(recipeBookStoreMock.getRecipeById).toHaveBeenCalledWith(
      'generated-123',
    );
    expect(offlineStoreMock.saveRecipe).toHaveBeenCalledWith(recipe);
    expect(getByIdMock).not.toHaveBeenCalled();
  });

  it('does not request an uncached generated recipe from Spoonacular', async () => {
    await expect(getRecipeById('generated-123')).rejects.toThrow(
      'AI-generated recipe "generated-123" is not available offline.',
    );

    expect(getByIdMock).not.toHaveBeenCalled();
  });


  it('returns a saved AI recipe from offline storage', async () => {
    const recipe = createRecipe({
      id: 'ai:generated-123',
      source: 'ai',
      steps: [
        {
          number: 1,
          instruction: 'Cook the pasta.',
          ingredients: [],
        },
      ],
    });

    offlineStoreMock.getRecipeById.mockReturnValue(recipe);

    const result = await getRecipeById('ai:generated-123');

    expect(result).toEqual(recipe);
    expect(offlineStoreMock.getRecipeById).toHaveBeenCalledWith(
      'ai:generated-123',
    );
    expect(getByIdMock).not.toHaveBeenCalled();
  });

  it('never sends an unsaved AI recipe ID to Spoonacular', async () => {
    await expect(
      getRecipeById('ai:generated-123'),
    ).rejects.toThrow('not available offline');

    expect(getByIdMock).not.toHaveBeenCalled();
  });

  it('returns the offline recipe without calling the provider', async () => {
    const recipe = createRecipe();

    offlineStoreMock.getRecipeById.mockReturnValue(recipe);

    const result = await getRecipeById('42');

    expect(result).toEqual(recipe);
    expect(offlineStoreMock.getRecipeById).toHaveBeenCalledWith('42');
    expect(getByIdMock).not.toHaveBeenCalled();
    expect(recipeBookStoreMock.getRecipeById).not.toHaveBeenCalled();
  });

  it('fetches the recipe from the provider when it is not available offline', async () => {
    const recipe = createRecipe();

    getByIdMock.mockResolvedValue(recipe);

    const result = await getRecipeById('42');

    expect(result).toEqual(recipe);
    expect(getByIdMock).toHaveBeenCalledWith('42');
  });

  it('caches the fetched recipe when it is already saved in the recipe book', async () => {
    const recipe = createRecipe();

    getByIdMock.mockResolvedValue(recipe);
    recipeBookStoreMock.getRecipeById.mockReturnValue(recipe);

    const result = await getRecipeById('42');

    expect(result).toEqual(recipe);
    expect(recipeBookStoreMock.getRecipeById).toHaveBeenCalledWith('42');
    expect(offlineStoreMock.saveRecipe).toHaveBeenCalledWith(recipe);
  });

  it('does not cache the fetched recipe when it is not saved in the recipe book', async () => {
    const recipe = createRecipe();

    getByIdMock.mockResolvedValue(recipe);
    recipeBookStoreMock.getRecipeById.mockReturnValue(undefined);

    const result = await getRecipeById('42');

    expect(result).toEqual(recipe);
    expect(recipeBookStoreMock.getRecipeById).toHaveBeenCalledWith('42');
    expect(offlineStoreMock.saveRecipe).not.toHaveBeenCalled();
  });

  it('propagates errors from the recipe provider', async () => {
    const error = new Error('Failed to fetch recipe');

    getByIdMock.mockRejectedValue(error);

    await expect(getRecipeById('42')).rejects.toThrow('Failed to fetch recipe');

    expect(offlineStoreMock.saveRecipe).not.toHaveBeenCalled();
  });
});