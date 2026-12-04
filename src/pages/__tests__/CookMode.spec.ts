import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { createMemoryHistory, createRouter } from 'vue-router';
import type { Recipe } from '@/types/recipe';
import type { RecipeProvider } from '@/adapters/recipes/recipe-provider';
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
  ingredients: [
    { id: 1, name: 'rice', amount: 200, unit: 'g' },
    { id: 2, name: 'tomato', amount: 2, unit: 'pcs' },
  ],
  steps: [
    { number: 1, instruction: 'Rinse the rice.', ingredients: [{ id: 1, name: 'rice', amount: 100, unit: 'g' }] },
    { number: 2, instruction: 'Cook the rice with the tomatoes.', ingredients: [
      { id: 1, name: 'rice', amount: 100, unit: 'g' },
      { id: 2, name: 'tomato', amount: 2, unit: 'pcs' },
    ] },
    { number: 3, instruction: 'Let it rest.', ingredients: [] },
  ],
};

async function mountPage() {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/recipes/:id', component: { template: '<div />' } },
      { path: '/recipes/:id/cook', component: CookMode },
    ],
  });
  await router.push('/recipes/42/cook');
  await router.isReady();
  const wrapper = mount(CookMode, {
    global: {
      plugins: [createPinia(), router],
      stubs: { RouterLink: { props: ['to'], template: '<a :href="to"><slot /></a>' } },
    },
  });
  return { wrapper, router };
}

describe('Cook Mode', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.stubEnv('VITE_SPOONACULAR_API_KEY', 'test-key');
    getByIdMock.mockReset();
  });
  afterEach(() => vi.unstubAllEnvs());

  it('starts on the first step and identifies the recipe', async () => {
    getByIdMock.mockResolvedValue(recipe);
    const { wrapper } = await mountPage();
    await flushPromises();
    expect(wrapper.get('[data-testid="cook-mode-recipe-title"]').text()).toBe('Tomato rice');
    expect(wrapper.get('[data-testid="cook-mode-step-counter"]').text()).toBe('Step 1 of 3');
    expect(wrapper.get('[data-testid="cook-mode-instruction"]').text()).toBe('Rinse the rice.');
    expect(wrapper.get('[data-testid="cook-mode-previous"]').attributes('disabled')).toBeDefined();
  });

  it('moves forwards and backwards without crossing the boundaries', async () => {
    getByIdMock.mockResolvedValue(recipe);
    const { wrapper } = await mountPage();
    await flushPromises();
    await wrapper.get('[data-testid="cook-mode-next"]').trigger('click');
    expect(wrapper.get('[data-testid="cook-mode-step-counter"]').text()).toBe('Step 2 of 3');
    expect(wrapper.get('[data-testid="cook-mode-instruction"]').text()).toBe('Cook the rice with the tomatoes.');
    await wrapper.get('[data-testid="cook-mode-previous"]').trigger('click');
    expect(wrapper.get('[data-testid="cook-mode-step-counter"]').text()).toBe('Step 1 of 3');
    await wrapper.get('[data-testid="cook-mode-previous"]').trigger('click');
    expect(wrapper.get('[data-testid="cook-mode-step-counter"]').text()).toBe('Step 1 of 3');
  });

  it('updates ingredients and step-specific quantities when navigating', async () => {
    getByIdMock.mockResolvedValue(recipe);
    const { wrapper } = await mountPage();
    await flushPromises();
    expect(wrapper.findAll('[data-testid="cook-mode-ingredient"]').map((item) => item.text())).toEqual(['rice100 g']);
    await wrapper.get('[data-testid="cook-mode-next"]').trigger('click');
    expect(wrapper.findAll('[data-testid="cook-mode-ingredient"]').map((item) => item.text())).toEqual(['rice100 g', 'tomato2 pcs']);
  });

  it('shows the instruction when a step has no ingredients', async () => {
    getByIdMock.mockResolvedValue(recipe);
    const { wrapper } = await mountPage();
    await flushPromises();
    await wrapper.get('[data-testid="cook-mode-next"]').trigger('click');
    await wrapper.get('[data-testid="cook-mode-next"]').trigger('click');
    expect(wrapper.get('[data-testid="cook-mode-instruction"]').text()).toBe('Let it rest.');
    expect(wrapper.get('[data-testid="cook-mode-no-step-ingredients"]').exists()).toBe(true);
    expect(wrapper.get('[data-testid="cook-mode-next"]').attributes('disabled')).toBeDefined();
  });

  it('renders a one-step recipe with both navigation actions disabled', async () => {
    getByIdMock.mockResolvedValue({ ...recipe, steps: [recipe.steps![0]!] });
    const { wrapper } = await mountPage();
    await flushPromises();
    expect(wrapper.get('[data-testid="cook-mode-step-counter"]').text()).toBe('Step 1 of 1');
    expect(wrapper.get('[data-testid="cook-mode-previous"]').attributes('disabled')).toBeDefined();
    expect(wrapper.get('[data-testid="cook-mode-next"]').attributes('disabled')).toBeDefined();
  });

  it('explains why Cook Mode is unavailable when there are no steps', async () => {
    getByIdMock.mockResolvedValue({ ...recipe, steps: [] });
    const { wrapper } = await mountPage();
    await flushPromises();
    expect(wrapper.get('[data-testid="cook-mode-no-steps"]').text()).toContain('does not include preparation steps');
  });
});
