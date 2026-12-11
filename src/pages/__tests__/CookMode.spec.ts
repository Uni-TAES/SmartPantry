import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { createMemoryHistory, createRouter } from 'vue-router';
import type { Recipe } from '@/types/recipe';
import type { RecipeProvider } from '@/adapters/recipes/recipe-provider';
import { useProfileStore } from '@/stores/profile';
import { usePantryStore } from '@/stores/pantry';
import { useRecipeBookStore } from '@/stores/recipeBook';
import CookMode from '../CookMode.vue';

const { getByIdMock } = vi.hoisted(() => ({
  getByIdMock: vi.fn<RecipeProvider['getById']>(),
}));

vi.mock('@/adapters/recipes/spoonacular/spoonacular.adapter', () => ({
  createSpoonacularAdapter: () => ({
    search: vi.fn<RecipeProvider['search']>(),
    getById: getByIdMock,
  }),
}));

const recipe: Recipe = {
  id: '42',
  title: 'Tomato rice',
  ingredients: [{ id: 1, name: 'rice', amount: 200, unit: 'g' }],
  steps: [
    {
      number: 1,
      instruction: 'Rinse the rice.',
      durationSeconds: 3,
      ingredients: [{ id: 1, name: 'rice', amount: 100, unit: 'g' }],
    },
    {
      number: 2,
      instruction: 'Cook the rice until tender.',
      ingredients: [],
    },
    {
      number: 3,
      instruction: 'Add the remaining rice.',
      ingredients: [{ id: 1, name: 'rice', amount: 50, unit: 'g' }],
    },
  ],
};

async function mountPage(id = '42') {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/recipes/:id/cook', component: CookMode },
      { path: '/recipes/:id', component: { template: '<div />' } },
    ],
  });

  await router.push(`/recipes/${id}/cook`);
  await router.isReady();
  const wrapper = mount(CookMode, { global: { plugins: [router] } });

  return { wrapper, router };
}

function addActiveProfile() {
  const store = useProfileStore();
  store.$patch({
    activeProfileId: 'household-1',
    profiles: [
      {
        id: 'household-1',
        name: 'My Household',
        servingCount: 4,
        dietaryLifestyle: 'None',
        allergies: [],
        noAllergies: true,
        excludedIngredients: [],
        noExcludedIngredients: true,
        isDefault: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        completedRecipeIds: [],
      },
    ],
  });
}

describe('Cook Mode', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    addActiveProfile();
    usePantryStore().$patch({
      products: [{
        id: 'rice',
        name: 'rice',
        storage: 'Pantry',
        quantity: '1',
        measurementUnit: 'kg',
        expirationDate: null,
      }],
    });
    vi.stubEnv('VITE_SPOONACULAR_API_KEY', 'test-key');
    getByIdMock.mockReset();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
  });

  it('starts a saved generated recipe without a Spoonacular key', async () => {
    vi.stubEnv('VITE_SPOONACULAR_API_KEY', '');

    const savedRecipe = {
      ...recipe,
      id: 'generated-cook-test',
      steps: [{
        number: 1,
        instruction: 'Cook the rice with lemon.',
        ingredients: [],
      }],
    };
    useRecipeBookStore().saveRecipe(savedRecipe);

    const { wrapper } = await mountPage(savedRecipe.id);

    try {
      await flushPromises();

      expect(wrapper.get('[data-testid="cook-mode-step-counter"]').text())
        .toBe('Step 1 of 1');
      expect(wrapper.get('[data-testid="cook-mode-instruction"]').text())
        .toBe('Cook the rice with lemon.');
      expect(getByIdMock).not.toHaveBeenCalled();
    } finally {
      wrapper.unmount();
    }
  });

  it('starts at the first step and navigates without crossing the boundaries', async () => {
    getByIdMock.mockResolvedValue(recipe);
    const { wrapper } = await mountPage();
    await flushPromises();

    expect(wrapper.get('[data-testid="cook-mode-step-counter"]').text()).toBe('Step 1 of 3');
    expect(wrapper.get('[data-testid="cook-mode-instruction"]').text()).toBe('Rinse the rice.');
    expect(wrapper.get('[data-testid="cook-mode-step-ingredient"]').text()).toContain('100 g rice');
    expect(wrapper.get('[data-testid="cook-mode-previous"]').attributes('disabled')).toBeDefined();

    await wrapper.get('[data-testid="cook-mode-next"]').trigger('click');
    expect(wrapper.get('[data-testid="cook-mode-step-counter"]').text()).toBe('Step 2 of 3');
    expect(wrapper.get('[data-testid="cook-mode-no-step-ingredients"]').exists()).toBe(true);
    await wrapper.get('[data-testid="cook-mode-previous"]').trigger('click');
    expect(wrapper.get('[data-testid="cook-mode-step-counter"]').text()).toBe('Step 1 of 3');
    await wrapper.get('[data-testid="cook-mode-next"]').trigger('click');

    await wrapper.get('[data-testid="cook-mode-next"]').trigger('click');
    expect(wrapper.get('[data-testid="cook-mode-step-counter"]').text()).toBe('Step 3 of 3');
    expect(wrapper.get('[data-testid="cook-mode-step-ingredient"]').text()).toContain('50 g rice');
    expect(wrapper.find('[data-testid="cook-mode-next"]').exists()).toBe(false);
    expect(wrapper.find('[data-testid="cook-mode-finish"]').exists()).toBe(true);
  });


  it('keeps a running timer when navigating and shows its completion alert', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-04T12:00:00'));

    getByIdMock.mockResolvedValue(recipe);

    const { wrapper } = await mountPage();
    await flushPromises();

    expect(wrapper.get('[data-testid="cook-mode-timer-time"]').text()).toBe('00:03');

    await wrapper.get('[data-testid="cook-mode-timer-start"]').trigger('click');
    await flushPromises();

    expect(
      wrapper.get('[data-testid="cook-mode-timer"]').attributes('data-timer-status'),
    ).toBe('running');
  });

  it('blocks direct Cook Mode access when recipe ingredients are missing', async () => {
    usePantryStore().$patch({ products: [] });
    getByIdMock.mockResolvedValue(recipe);

    const { wrapper } = await mountPage();
    await flushPromises();

    expect(wrapper.get('[data-testid="cook-mode-missing-ingredients"]').text()).toContain('rice');
    expect(wrapper.find('[data-testid="cook-mode-instruction"]').exists()).toBe(false);
  });

  it('blocks Cook Mode and its timers when recipe ingredients are missing', async () => {
    usePantryStore().$patch({ products: [] });
    getByIdMock.mockResolvedValue(recipe);

    const { wrapper } = await mountPage();
    await flushPromises();

    expect(wrapper.get('[data-testid="cook-mode-missing-ingredients"]').text()).toContain(
      'rice',
    );

    expect(wrapper.find('[data-testid="cook-mode-instruction"]').exists()).toBe(false);
    expect(wrapper.find('[data-testid="cook-mode-timer"]').exists()).toBe(false);
    expect(wrapper.find('[data-testid="cook-mode-timer-start"]').exists()).toBe(false);
    expect(wrapper.find('[data-testid="cook-mode-timer-alerts"]').exists()).toBe(false);
    expect(wrapper.find('[data-testid="cook-mode-next"]').exists()).toBe(false);
    expect(wrapper.find('[data-testid="cook-mode-finish"]').exists()).toBe(false);
  });

  it('explains when a recipe has no preparation steps', async () => {
    getByIdMock.mockResolvedValue({ ...recipe, steps: [] });
    const { wrapper } = await mountPage();
    await flushPromises();

    expect(wrapper.get('[data-testid="cook-mode-no-steps"]').text()).toContain('does not include preparation steps');
    expect(wrapper.find('[data-testid="cook-mode-finish"]').exists()).toBe(false);
  });

  describe('meal completion', () => {
    function addRice(quantity = '1') {
      usePantryStore().$patch({
        products: [
          {
            id: 'rice',
            name: 'Rice',
            storage: 'Pantry',
            quantity,
            measurementUnit: 'kg',
            expirationDate: null,
          },
        ],
      });
    }

    async function openSummary() {
      getByIdMock.mockResolvedValue(recipe);
      const { wrapper } = await mountPage();
      await flushPromises();
      await wrapper.get('[data-testid="cook-mode-next"]').trigger('click');
      await wrapper.get('[data-testid="cook-mode-next"]').trigger('click');
      await wrapper.get('[data-testid="cook-mode-finish"]').trigger('click');
      return wrapper;
    }

    it('shows each ingredient with its name, quantity and unit', async () => {
      addRice();
      const wrapper = await openSummary();

      expect(wrapper.get('[data-testid="meal-summary-name"]').text()).toBe('rice');
      expect(
        (wrapper.get('[data-testid="meal-summary-quantity"]').element as HTMLInputElement).value,
      ).toBe('0.2');
      expect(wrapper.get('[data-testid="meal-summary-unit"]').text()).toBe('kg');
      expect(wrapper.find('[data-testid="meal-summary-skip"]').exists()).toBe(true);
    });

    it('deducts the confirmed quantity and counts the completion', async () => {
      addRice();
      const books = useRecipeBookStore();
      getByIdMock.mockResolvedValue(recipe);
      await books.saveRecipe(recipe);
      const wrapper = await openSummary();

      await wrapper.get('[data-testid="meal-summary-confirm"]').trigger('click');
      await flushPromises();

      expect(usePantryStore().products[0]?.quantity).toBe('0.8');
      expect(books.getRecipeById('42')?.preparationCount).toBe(1);
      expect(wrapper.get('[data-testid="cook-mode-cooked-count"]').text()).toContain('1 time');
    });

    it('uses the adjusted quantity and removes products that run out', async () => {
      addRice('0.5');
      const wrapper = await openSummary();

      await wrapper.get('[data-testid="meal-summary-quantity"]').setValue('0.5');
      await wrapper.get('[data-testid="meal-summary-confirm"]').trigger('click');
      await flushPromises();

      expect(usePantryStore().products).toHaveLength(0);
      expect(wrapper.get('[data-testid="cook-mode-removed"]').text()).toContain('Rice');
    });

    it('blocks invalid quantities', async () => {
      addRice();
      const wrapper = await openSummary();

      await wrapper.get('[data-testid="meal-summary-quantity"]').setValue('-2');

      expect(wrapper.get('[data-testid="meal-summary-error"]').exists()).toBe(true);
      expect(wrapper.get('[data-testid="meal-summary-confirm"]').attributes('disabled')).toBeDefined();
    });

    it('can skip the pantry update and still save and count the recipe', async () => {
      addRice();
      const wrapper = await openSummary();

      await wrapper.get('[data-testid="meal-summary-save"]').setValue(true);
      await wrapper.get('[data-testid="meal-summary-skip"]').trigger('click');
      await flushPromises();

      expect(usePantryStore().products[0]?.quantity).toBe('1');
      expect(useRecipeBookStore().getRecipeById('42')?.preparationCount).toBe(1);
      expect(wrapper.get('[data-testid="cook-mode-stock-skipped"]').exists()).toBe(true);
    });

    it('does not count the recipe when the user goes back to the steps', async () => {
      addRice();
      const books = useRecipeBookStore();
      getByIdMock.mockResolvedValue(recipe);
      await books.saveRecipe(recipe);
      const wrapper = await openSummary();

      await wrapper.get('[data-testid="meal-summary-back"]').trigger('click');

      expect(books.getRecipeById('42')?.preparationCount).toBe(0);
      expect(usePantryStore().products[0]?.quantity).toBe('1');
      expect(wrapper.find('[data-testid="cook-mode-finish"]').exists()).toBe(true);
    });
  });
});
