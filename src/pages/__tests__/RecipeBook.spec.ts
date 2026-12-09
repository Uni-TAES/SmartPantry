import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import RecipeBook from '../RecipeBook.vue';
import { useRecipeBookStore } from '@/stores/recipeBook';
import type { Recipe } from '@/types/recipe';
import type { RecipeProvider } from '@/adapters/recipes/recipe-provider';

const { getByIdMock } = vi.hoisted(() => ({
  getByIdMock: vi.fn<RecipeProvider["getById"]>(),
}));

vi.mock("@/adapters/recipes/spoonacular/spoonacular.adapter", () => ({
  createSpoonacularAdapter: () => ({
    getById: getByIdMock,
    search: vi.fn<() => void>(),
  }),
}));


const createRecipe = (overrides: Partial<Recipe> = {}): Recipe => ({
  id: '42',
  title: 'Pasta with garlic',
  ingredients: [{ name: 'pasta' }, { name: 'garlic' }],
  readyInMinutes: 20,
  servings: 2,
  ...overrides,
});


function mockRecipeLookup(...recipes: Recipe[]) {
  const recipesById = new Map(
    recipes.map((recipe) => [recipe.id, recipe]),
  );

  getByIdMock.mockImplementation(async (id: string) =>
    recipesById.get(id) ?? createRecipe({ id }),
  );
}

function mountPage() {
  return mount(RecipeBook, {
    global: {
      stubs: {
        RouterLink: { props: ['to'], template: '<a :href="to"><slot /></a>' },
      },
    },
  });
}

describe('Recipe Book page', () => {
  beforeEach(() => {
    setActivePinia(createPinia());

    getByIdMock.mockReset();
    getByIdMock.mockImplementation(async (id: string) =>
      createRecipe({ id }),
    );
  });
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('shows an empty state when no recipes have been saved', () => {
    const wrapper = mountPage();

    expect(wrapper.find('[data-testid="recipe-book-empty"]').exists()).toBe(true);
    expect(wrapper.findAll('[data-testid="saved-recipe-card"]')).toHaveLength(0);
  });

  it('renders saved recipes and their preparation counts', async () => {
    const store = useRecipeBookStore();
    await store.saveRecipe(createRecipe());
    store.markAsPrepared('42');

    const wrapper = mountPage();

    expect(wrapper.findAll('[data-testid="saved-recipe-card"]')).toHaveLength(1);
    expect(wrapper.text()).toContain('Pasta with garlic');
    expect(wrapper.text()).toContain('Prepared 1 times');
  });

  it('filters recipes by collection', async () => {
    const store = useRecipeBookStore();
    await store.saveRecipe(createRecipe());
    await store.saveRecipe(createRecipe({ id: '43', title: 'Vegetable soup' }));
    const collection = store.createCollection('Dinner');
    store.addRecipeToCollection(collection.id, '42');

    const wrapper = mountPage();
    await wrapper.get(`[data-testid="filter-collection-${collection.id}"]`).trigger('click');

    const cards = wrapper.findAll('[data-testid="saved-recipe-card"]');
    expect(cards).toHaveLength(1);
    expect(cards[0]!.text()).toContain('Pasta with garlic');
    expect(cards[0]!.text()).not.toContain('Vegetable soup');
  });

  it('shows only uncategorized recipes in the uncategorized filter', async () => {
    const store = useRecipeBookStore();
    const recipe = createRecipe();
    const secondRecipe = createRecipe({
      id: '43',
      title: 'Vegetable soup',
    });

    mockRecipeLookup(recipe, secondRecipe);

    await store.saveRecipe(recipe);
    await store.saveRecipe(secondRecipe);

    const collection = store.createCollection('Dinner');
    store.addRecipeToCollection(collection.id, '42');

    const wrapper = mountPage();
    await wrapper.get('[data-testid="filter-uncategorized"]').trigger('click');

    const cards = wrapper.findAll('[data-testid="saved-recipe-card"]');
    expect(cards).toHaveLength(1);
    expect(cards[0]!.text()).toContain('Vegetable soup');
  });

  it('removes a saved recipe from the book', async () => {
    const store = useRecipeBookStore();
    await store.saveRecipe(createRecipe());

    const wrapper = mountPage();
    await wrapper.get('[data-testid="remove-recipe-42"]').trigger('click');
    await flushPromises();

    expect(store.recipes).toHaveLength(0);
    expect(wrapper.find('[data-testid="recipe-book-empty"]').exists()).toBe(true);
  });

  it('shows all saved recipes by default', async () => {
    const store = useRecipeBookStore();
    await store.saveRecipe(createRecipe());
    await store.saveRecipe(createRecipe({ id: '43', title: 'Vegetable soup' }));

    const wrapper = mountPage();

    expect(wrapper.findAll('[data-testid="saved-recipe-card"]')).toHaveLength(2);
    expect(wrapper.get('[data-testid="filter-all-recipes"]').text()).toContain('2');
  });

  it('shows an empty state when a collection has no recipes', async () => {
    const collection = useRecipeBookStore().createCollection('Desserts');
    const wrapper = mountPage();

    await wrapper.get(`[data-testid="filter-collection-${collection.id}"]`).trigger('click');

    expect(wrapper.findAll('[data-testid="saved-recipe-card"]')).toHaveLength(0);
    expect(wrapper.get('[data-testid="recipe-book-filter-empty"]').text()).toContain('No recipes here yet');
    expect(wrapper.text()).toContain('Desserts');
  });

  it('creates a collection from the page header', async () => {
    const wrapper = mountPage();

    await wrapper.get('[data-testid="create-collection"]').trigger('click');
    await flushPromises();

    const input = document.body.querySelector<HTMLInputElement>('[data-testid="collection-name-input"]')!;
    input.value = 'Meal prep';
    input.dispatchEvent(new Event('input'));
    await flushPromises();
    document.body.querySelector<HTMLButtonElement>('[data-testid="create-collection-dialog"] button[type="submit"]')!.click();
    await flushPromises();

    expect(useRecipeBookStore().collections.map(({ name }) => name)).toEqual(['Meal prep']);
    expect(wrapper.text()).toContain('Meal prep');
  });

  it('adds a saved recipe to an existing collection from its card', async () => {
    const store = useRecipeBookStore();
    const recipe = createRecipe();
    const collection = store.createCollection('Dinner');
    await store.saveRecipe(recipe);
    const wrapper = mountPage();

    await wrapper.get('[data-testid="organize-recipe-42"]').trigger('click');
    await flushPromises();
    document.body.querySelector<HTMLButtonElement>(`[data-testid="select-collection-${collection.id}"]`)!.click();
    await flushPromises();

    expect(collection.recipeIds).toEqual(['42']);
    expect(store.recipes).toHaveLength(1);
    expect(wrapper.get('[data-testid="recipe-book-feedback"]').text()).toContain('Added to “Dinner”.');
  });

  it('creates a collection from the organize dialog and adds the selected recipe to it', async () => {
    const store = useRecipeBookStore();
    await store.saveRecipe(createRecipe());
    const wrapper = mountPage();

    await wrapper.get('[data-testid="organize-recipe-42"]').trigger('click');
    await flushPromises();
    document.body.querySelector<HTMLButtonElement>('[data-testid="create-collection-from-save"]')!.click();
    await flushPromises();

    const input = document.body.querySelector<HTMLInputElement>('[data-testid="collection-name-input"]')!;
    input.value = 'Quick dinners';
    input.dispatchEvent(new Event('input'));
    await flushPromises();
    document.body.querySelector<HTMLButtonElement>('[data-testid="create-collection-dialog"] button[type="submit"]')!.click();
    await flushPromises();

    expect(store.collections).toHaveLength(1);
    expect(store.collections[0]!.name).toBe('Quick dinners');
    expect(store.collections[0]!.recipeIds).toEqual(['42']);
    expect(store.recipes).toHaveLength(1);
    expect(wrapper.get('[data-testid="recipe-book-feedback"]').text()).toContain('Pasta with garlic” added');
  });

  it('does not add a recipe to a newly created collection after the organize dialog was dismissed', async () => {
    const store = useRecipeBookStore();
    await store.saveRecipe(createRecipe());
    const wrapper = mountPage();

    await wrapper.get('[data-testid="organize-recipe-42"]').trigger('click');
    await flushPromises();
    document.body.querySelector<HTMLButtonElement>('[data-testid="collection-selector-dialog"] [data-slot="dialog-close"]')!.click();
    await flushPromises();

    await wrapper.get('[data-testid="create-collection"]').trigger('click');
    await flushPromises();
    const input = document.body.querySelector<HTMLInputElement>('[data-testid="collection-name-input"]')!;
    input.value = 'New collection';
    input.dispatchEvent(new Event('input'));
    await flushPromises();
    document.body.querySelector<HTMLButtonElement>('[data-testid="create-collection-dialog"] button[type="submit"]')!.click();
    await flushPromises();

    expect(store.collections[0]!.recipeIds).toEqual([]);
    expect(store.recipes).toHaveLength(1);
  });

  it('does not duplicate collection membership when organizing a recipe twice', async () => {
    const store = useRecipeBookStore();
    await store.saveRecipe(createRecipe());
    const collection = store.createCollection('Dinner');
    const wrapper = mountPage();

    for (let attempt = 0; attempt < 2; attempt++) {
      await wrapper.get('[data-testid="organize-recipe-42"]').trigger('click');
      await flushPromises();
      document.body.querySelector<HTMLButtonElement>(`[data-testid="select-collection-${collection.id}"]`)!.click();
      await flushPromises();
    }

    expect(collection.recipeIds).toEqual(['42']);
    expect(store.recipes).toHaveLength(1);
  });

  it('shows a useful error when a collection name is already in use', async () => {
    const store = useRecipeBookStore();
    store.createCollection('Dinner');
    const wrapper = mountPage();

    await wrapper.get('[data-testid="create-collection"]').trigger('click');
    await flushPromises();
    const input = document.body.querySelector<HTMLInputElement>('[data-testid="collection-name-input"]')!;
    input.value = 'dinner';
    input.dispatchEvent(new Event('input'));
    await flushPromises();
    document.body.querySelector<HTMLButtonElement>('[data-testid="create-collection-dialog"] button[type="submit"]')!.click();
    await flushPromises();

    expect(store.collections).toHaveLength(1);
    expect(wrapper.get('[data-testid="recipe-book-feedback"]').text()).toContain(
      'A collection with this name already exists.',
    );
  });

  it('deletes a collection without deleting its saved recipes', async () => {
    const store = useRecipeBookStore();
    await store.saveRecipe(createRecipe());
    const collection = store.createCollection('Dinner');
    store.addRecipeToCollection(collection.id, '42');
    const wrapper = mountPage();

    await wrapper.get(`[data-testid="delete-collection-${collection.id}"]`).trigger('click');

    expect(store.collections).toHaveLength(0);
    expect(store.recipes).toHaveLength(1);
    expect(wrapper.findAll('[data-testid="saved-recipe-card"]')).toHaveLength(1);
    expect(wrapper.get('[data-testid="recipe-book-feedback"]').text()).toContain('Your saved recipes were kept.');
  });

  it('returns to all recipes after deleting the currently selected collection', async () => {
    const store = useRecipeBookStore();
    await store.saveRecipe(createRecipe());
    const collection = store.createCollection('Dinner');
    store.addRecipeToCollection(collection.id, '42');
    const wrapper = mountPage();

    await wrapper.get(`[data-testid="filter-collection-${collection.id}"]`).trigger('click');
    await wrapper.get(`[data-testid="delete-collection-${collection.id}"]`).trigger('click');

    expect(wrapper.findAll('[data-testid="saved-recipe-card"]')).toHaveLength(1);
    expect(wrapper.text()).toContain('My Recipe Book');
  });

  it('removes a recipe from every collection when removing it from the book', async () => {
    const store = useRecipeBookStore();
    await store.saveRecipe(createRecipe());
    const first = store.createCollection('Dinner');
    const second = store.createCollection('Favorites');
    store.addRecipeToCollection(first.id, '42');
    store.addRecipeToCollection(second.id, '42');
    const wrapper = mountPage();

    await wrapper.get('[data-testid="remove-recipe-42"]').trigger('click');

    expect(store.recipes).toHaveLength(0);
    expect(first.recipeIds).toEqual([]);
    expect(second.recipeIds).toEqual([]);
  });

  it('shows the fallback artwork when a recipe has no image', async () => {
    await useRecipeBookStore().saveRecipe(createRecipe({ image: undefined }));
    const wrapper = mountPage();

    const image = wrapper.get('[data-testid="saved-recipe-card"] img');

    expect(image.attributes('src')).toContain('recipe-fallback.webp');
    expect(image.attributes('alt')).toBe('Pasta with garlic');
  });

  it('shows the recipe summary and cooking metadata when available', async () => {
    const recipe = createRecipe({
      summary: 'A quick weeknight dinner.',
      readyInMinutes: 25,
      servings: 4,
    });

    mockRecipeLookup(recipe);

    await useRecipeBookStore().saveRecipe(recipe);

    const wrapper = mountPage();

    expect(wrapper.text()).toContain('A quick weeknight dinner.');
    expect(wrapper.text()).toContain('25 min');
    expect(wrapper.text()).toContain('4 servings');
  });

  it('does not render optional cooking metadata when it is unavailable', async () => {
    const recipe = createRecipe({
      readyInMinutes: undefined,
      servings: undefined,
      summary: undefined,
    });

    mockRecipeLookup(recipe);

    await useRecipeBookStore().saveRecipe(recipe);

    const wrapper = mountPage();

    expect(wrapper.text()).not.toContain('min');
    expect(wrapper.text()).not.toContain('servings');
  });

  it('does not offer the save-without-collection action when organizing a saved recipe', async () => {
    await useRecipeBookStore().saveRecipe(createRecipe());
    const wrapper = mountPage();

    await wrapper.get('[data-testid="organize-recipe-42"]').trigger('click');
    await flushPromises();

    expect(document.body.querySelector('[data-testid="save-without-collection"]')).toBeNull();
    wrapper.unmount();
  });

  it('clears the selected recipe when the organize dialog is dismissed', async () => {
    await useRecipeBookStore().saveRecipe(createRecipe());
    const wrapper = mountPage();

    await wrapper.get('[data-testid="organize-recipe-42"]').trigger('click');
    await flushPromises();
    document.body.querySelector<HTMLButtonElement>('[data-testid="collection-selector-dialog"] [data-slot="dialog-close"]')!.click();
    await flushPromises();

    expect(document.body.querySelector('[data-testid="collection-selector-dialog"]')).toBeNull();
  });

  it('increments the preparation count', async () => {
    const store = useRecipeBookStore();
    await store.saveRecipe(createRecipe());

    const wrapper = mountPage();
    await wrapper.get('[data-testid="mark-prepared-42"]').trigger('click');

    expect(store.getRecipeById('42')?.preparationCount).toBe(1);
  });
});
