import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { flushPromises, mount } from "@vue/test-utils";
import { createPinia, setActivePinia } from "pinia";
import { createMemoryHistory, createRouter } from "vue-router";
import type { Recipe } from "@/types/recipe";
import type { RecipeProvider } from "@/adapters/recipes/recipe-provider";
import { usePantryStore } from "@/stores/pantry";
import { SpoonacularApiError } from "@/adapters/recipes/spoonacular/spoonacular.client";
import { useRecipeSearchStore } from "@/stores/recipeSearch";
import { useShoppingListStore } from "@/stores/shoppingList";
import { useRecipeBookStore } from "@/stores/recipeBook";
import RecipeDetails from "../RecipeDetails.vue";

const { getByIdMock } = vi.hoisted(() => ({
  getByIdMock: vi.fn<RecipeProvider["getById"]>(),
}));

vi.mock("@/adapters/recipes/spoonacular/spoonacular.adapter", () => ({
  createSpoonacularAdapter: () => ({
    search: vi.fn<RecipeProvider["search"]>(),
    getById: getByIdMock,
  }),
}));

const recipe: Recipe = {
  id: "42",
  title: "Tomato rice",
  image: "https://img.spoonacular.com/42.jpg",
  summary: "A quick and easy dish.",
  sourceUrl: "https://example.com/tomato-rice",
  readyInMinutes: 25,
  servings: 2,
  ingredients: [
    { id: 1, name: "rice", amount: 200, unit: "g" },
    { id: 2, name: "tomatoes", amount: 2 },
    { id: 3, name: "onion", amount: 0.5 },
  ],
  steps: [{ number: 1, instruction: "Cook the rice.", ingredients: [] }],
};

function addPantryProducts(...names: string[]) {
  usePantryStore().$patch({
    products: names.map((name, index) => ({
      id: String(index),
      name,
      storage: "Pantry",
      quantity: "1",
      measurementUnit: "unit",
      expirationDate: null,
    })),
  });
}

async function mountPage(id = "42") {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: "/recipes", component: { template: "<div />" } },
      { path: "/recipes/:id/cook", component: { template: "<div />" } },
      { path: "/recipes/:id", component: RecipeDetails },
    ],
  });

  await router.push(`/recipes/${id}`);
  await router.isReady();

  const wrapper = mount(RecipeDetails, { global: { plugins: [router] } });

  return { wrapper, router };
}

describe("Recipe details page (US10)", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.stubEnv("VITE_SPOONACULAR_API_KEY", "test-key");
    getByIdMock.mockReset();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("loads the recipe from the id in the URL", async () => {
    getByIdMock.mockResolvedValue(recipe);

    await mountPage("42");
    await flushPromises();

    expect(getByIdMock).toHaveBeenCalledWith("42");
  });

  it("opens a generated recipe from the recipe book without a Spoonacular key", async () => {
    vi.stubEnv("VITE_SPOONACULAR_API_KEY", "");

    const savedRecipe = {
      ...recipe,
      id: "generated-detail-test",
      title: "Lemon rice",
    };
    useRecipeBookStore().saveRecipe(savedRecipe);

    const { wrapper } = await mountPage(savedRecipe.id);

    try {
      await flushPromises();

      expect(wrapper.get('[data-testid="recipe-details-title"]').text())
        .toBe("Lemon rice");
      expect(getByIdMock).not.toHaveBeenCalled();
    } finally {
      wrapper.unmount();
    }
  });

  it("shows a loading state while the recipe is being fetched", async () => {
    let resolveRecipe: (value: Recipe) => void = () => { };
    getByIdMock.mockReturnValue(
      new Promise<Recipe>((resolve) => {
        resolveRecipe = resolve;
      }),
    );

    const { wrapper } = await mountPage();

    expect(wrapper.find('[data-testid="recipe-details-loading"]').exists()).toBe(true);

    resolveRecipe(recipe);
    await flushPromises();

    expect(wrapper.find('[data-testid="recipe-details-loading"]').exists()).toBe(false);
  });

  it("shows the fallback artwork when a recipe has no image", async () => {
    getByIdMock.mockResolvedValue({
      ...recipe,
      image: "",
    });

    const { wrapper } = await mountPage();
    await flushPromises();

    const image = wrapper.get('[data-testid="recipe-details-image"]');

    expect(image.attributes("src")).toContain("recipe-fallback.webp");
    expect(image.attributes("alt")).toBe("Tomato rice");
  });

  it("shows the fallback artwork when the recipe image fails to load", async () => {
    getByIdMock.mockResolvedValue(recipe);

    const { wrapper } = await mountPage();
    await flushPromises();

    const image = wrapper.get('[data-testid="recipe-details-image"]');

    await image.trigger("error");

    expect(image.attributes("src")).not.toBe(recipe.image);
  });

  it("shows the recipe name, image and summary without leaving the app", async () => {
    getByIdMock.mockResolvedValue(recipe);

    const { wrapper } = await mountPage();
    await flushPromises();

    expect(wrapper.get('[data-testid="recipe-details-title"]').text()).toBe("Tomato rice");
    expect(wrapper.get('[data-testid="recipe-details-image"]').attributes("src")).toBe(
      recipe.image,
    );
    expect(wrapper.get('[data-testid="recipe-details-summary"]').text()).toBe(
      "A quick and easy dish.",
    );
    expect(wrapper.find('a[href="https://example.com/tomato-rice"]').exists()).toBe(false);
  });

  it("lists the ingredients and marks which ones are in the pantry", async () => {
    addPantryProducts("Rice", "Tomato");
    getByIdMock.mockResolvedValue(recipe);

    const { wrapper } = await mountPage();
    await flushPromises();

    const ingredients = wrapper.findAll('[data-testid="recipe-details-ingredient"]');

    expect(ingredients).toHaveLength(3);
    expect(ingredients[0]!.text()).toContain("200 g rice");
    expect(ingredients[0]!.text()).toContain("In pantry");
    expect(ingredients[1]!.text()).toContain("In pantry");
    expect(ingredients[2]!.text()).toContain("0.5 onion");
    expect(ingredients[2]!.text()).toContain("Missing");
    expect(wrapper.get('[data-testid="recipe-details-pantry-count"]').text()).toBe(
      "You have 2 of 3 ingredients in your pantry.",
    );
  });

  it("only counts ingredients the pantry has, whatever the search said", async () => {
    addPantryProducts("Rice");
    useRecipeSearchStore().setResults([
      {
        ...recipe,
        ingredients: [
          { id: 1, name: "rice", inPantry: true },
          { id: 2, name: "tomatoes", inPantry: true },
          { id: 3, name: "onion", inPantry: false },
        ],
      },
    ]);
    getByIdMock.mockResolvedValue(recipe);

    const { wrapper } = await mountPage();
    await flushPromises();

    expect(wrapper.get('[data-testid="recipe-details-pantry-count"]').text()).toBe(
      "You have 1 of 3 ingredients in your pantry.",
    );
  });

  it("adds the missing ingredients to the shopping list (US55)", async () => {
    addPantryProducts("Rice", "Tomato");
    getByIdMock.mockResolvedValue(recipe);

    const { wrapper } = await mountPage();
    await flushPromises();

    const button = wrapper.get('[data-testid="recipe-details-add-missing"]');
    expect(button.text()).toContain("Add 1 missing to shopping list");

    await button.trigger("click");

    expect(useShoppingListStore().items).toMatchObject([
      { name: "onion", quantity: 0.5, unit: "", checked: false },
    ]);
    expect(wrapper.get('[data-testid="recipe-shopping-list-message"]').text()).toContain(
      "Shopping list updated: 1 ingredient added.",
    );
  });

  it("disables the action when the user has every ingredient (US55)", async () => {
    addPantryProducts("Rice", "Tomato", "Onion");
    getByIdMock.mockResolvedValue(recipe);

    const { wrapper } = await mountPage();
    await flushPromises();

    expect(
      wrapper.get('[data-testid="recipe-details-add-missing"]').attributes("disabled"),
    ).toBeDefined();
    expect(wrapper.find('[data-testid="recipe-details-nothing-missing"]').exists()).toBe(true);
  });

  it("links back to the recipe search", async () => {
    getByIdMock.mockResolvedValue(recipe);

    const { wrapper } = await mountPage();
    await flushPromises();

    expect(wrapper.get('[data-testid="recipe-details-back"]').attributes("href")).toBe(
      "/recipes",
    );
  });


  it("offers Cook Mode when the recipe has preparation steps and all ingredients are available", async () => {
    addPantryProducts("Rice", "Tomato", "Onion");
    getByIdMock.mockResolvedValue(recipe);

    const { wrapper, router } = await mountPage();
    await flushPromises();

    await wrapper.get('[data-testid="recipe-details-start-cooking"]').trigger("click");
    await flushPromises();

    expect(router.currentRoute.value.path).toBe("/recipes/42/cook");
  });



  it("blocks Cook Mode when recipe ingredients are missing", async () => {
    addPantryProducts("Rice", "Tomato");
    getByIdMock.mockResolvedValue(recipe);

    const { wrapper, router } = await mountPage();
    await flushPromises();

    expect(
      wrapper.get('[data-testid="recipe-details-start-cooking"]').attributes("disabled"),
    ).toBeDefined();
    expect(
      wrapper.get('[data-testid="recipe-details-missing-ingredients"]').text(),
    ).toContain("onion");
    expect(router.currentRoute.value.path).toBe("/recipes/42");
  });

  it("explains why Cook Mode is unavailable when the recipe has no steps", async () => {
    getByIdMock.mockResolvedValue({ ...recipe, steps: [] });

    const { wrapper } = await mountPage();
    await flushPromises();

    expect(wrapper.get('[data-testid="recipe-details-start-cooking"]').attributes("disabled")).toBeDefined();
    expect(wrapper.get('[data-testid="recipe-details-no-steps"]').text()).toContain("Cooking instructions are not available");
  });

  it("shows a message and lets the user retry when the API is unavailable", async () => {
    getByIdMock.mockRejectedValueOnce(new Error("503")).mockResolvedValueOnce(recipe);

    const { wrapper } = await mountPage();
    await flushPromises();

    expect(wrapper.get('[data-testid="recipe-details-error"]').text()).toContain(
      "We could not load this recipe right now",
    );

    await wrapper.get('[data-testid="recipe-details-retry"]').trigger("click");
    await flushPromises();

    expect(getByIdMock).toHaveBeenCalledTimes(2);
    expect(wrapper.find('[data-testid="recipe-details"]').exists()).toBe(true);
  });

  it("explains when the daily API limit has been reached", async () => {
    getByIdMock.mockRejectedValue(new SpoonacularApiError("402", 402));

    const { wrapper } = await mountPage();
    await flushPromises();

    expect(wrapper.get('[data-testid="recipe-details-error"]').text()).toContain(
      "The daily limit of recipe searches has been reached",
    );
  });

  it("shows a configuration message when the API key is missing", async () => {
    vi.stubEnv("VITE_SPOONACULAR_API_KEY", "");

    const { wrapper } = await mountPage();
    await flushPromises();

    expect(getByIdMock).not.toHaveBeenCalled();
    expect(wrapper.get('[data-testid="recipe-details-error"]').text()).toContain(
      "not configured",
    );
  });
});

describe("Saving from the recipe details page", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.stubEnv("VITE_SPOONACULAR_API_KEY", "test-key");
    getByIdMock.mockReset();
    getByIdMock.mockResolvedValue(recipe);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    document.body.innerHTML = "";
  });

  it("saves the recipe into the recipe book the same way as the recipe cards", async () => {
    const { wrapper } = await mountPage();
    await flushPromises();

    await wrapper.get('[data-testid="recipe-details-save"]').trigger("click");
    await flushPromises();

    document.body.querySelector<HTMLButtonElement>('[data-testid="save-without-collection"]')!.click();
    await flushPromises();

    expect(useRecipeBookStore().recipes.map(({ id }) => id)).toEqual([recipe.id]);
    expect(wrapper.find('[data-testid="recipe-details-save"]').exists()).toBe(false);
    expect(wrapper.find('[data-testid="recipe-details-saved"]').exists()).toBe(true);
    wrapper.unmount();
  });

  it("saves the recipe into an existing collection", async () => {
    const collection = useRecipeBookStore().createCollection("Weeknight meals");
    const { wrapper } = await mountPage();
    await flushPromises();

    await wrapper.get('[data-testid="recipe-details-save"]').trigger("click");
    await flushPromises();

    document.body.querySelector<HTMLButtonElement>(`[data-testid="select-collection-${collection.id}"]`)!.click();
    await flushPromises();

    expect(collection.recipeIds).toContain(recipe.id);
    wrapper.unmount();
  });

  it("shows that a recipe is already in the recipe book", async () => {
    useRecipeBookStore().saveRecipe(recipe);

    const { wrapper } = await mountPage();
    await flushPromises();

    expect(wrapper.find('[data-testid="recipe-details-save"]').exists()).toBe(false);
    expect(wrapper.find('[data-testid="recipe-details-saved"]').exists()).toBe(true);
    wrapper.unmount();
  });
});
