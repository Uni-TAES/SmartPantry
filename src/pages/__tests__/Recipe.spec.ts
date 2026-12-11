import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { flushPromises, mount } from "@vue/test-utils";
import { createPinia, setActivePinia } from "pinia";
import type { Recipe as RecipeType } from "@/types/recipe";
import type { RecipeProvider } from "@/adapters/recipes/recipe-provider";
import { usePantryStore } from "@/stores/pantry";
import { SpoonacularApiError } from "@/adapters/recipes/spoonacular/spoonacular.client";
import { useShoppingListStore } from "@/stores/shoppingList";
import { useRecipeBookStore } from "@/stores/recipeBook";
import { useProfileStore } from "@/stores/profile";
import Recipe from "../Recipe.vue";

const { searchMock, getByIdMock } = vi.hoisted(() => ({
  searchMock: vi.fn<RecipeProvider["search"]>(),
  getByIdMock: vi.fn<RecipeProvider["getById"]>(),
}));

vi.mock("@/adapters/recipes/spoonacular/spoonacular.adapter", () => ({
  createSpoonacularAdapter: () => ({
    search: searchMock,
    getById: getByIdMock,
  }),
}));

const recipe: RecipeType = {
  id: "42",
  title: "Tomato rice",
  image: "https://img.spoonacular.com/42.jpg",
  summary: "A quick and easy dish.",
  ingredients: [
    { id: 1, name: "rice", inPantry: true },
    { id: 2, name: "tomatoes", inPantry: true },
    { id: 3, name: "onion", amount: 1, unit: "", inPantry: false },
    { id: 4, name: "garlic", amount: 2, unit: "cloves", inPantry: false },
  ],
};

const completeRecipe: Recipe = {
  id: recipe.id,
  title: recipe.title,
  image: recipe.image,
  summary: recipe.summary,
  instructions: "Cook the rice and prepare the sauce.",
  preparationCount: 0,
  extendedIngredients: [
    {
      id: 1,
      name: "rice",
      original: "1 cup rice",
    },
  ],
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

function addPantryProductsExpiring(products: { name: string; expiresInDays: number | null }[]) {
  usePantryStore().$patch({
    products: products.map(({ name, expiresInDays }, index) => {
      const expirationDate =
        expiresInDays === null ? null : new Date(Date.now() + expiresInDays * 86_400_000);

      return {
        id: String(index),
        name,
        storage: "Pantry",
        quantity: "1",
        measurementUnit: "unit",
        expirationDate,
      };
    }),
  });
}

function setActiveProfile(dietaryLifestyle: string, allergies: string[] = []) {
  useProfileStore().$patch({
    profiles: [
      {
        id: "p1",
        name: "Home",
        servingCount: 2,
        dietaryLifestyle,
        allergies,
        noAllergies: allergies.length === 0,
        excludedIngredients: [],
        noExcludedIngredients: true,
        isDefault: true,
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-01T00:00:00.000Z",
      },
    ],
    activeProfileId: "p1",
  });
}

function mountPage() {
  return mount(Recipe, {
    global: {
      stubs: {
        RouterLink: { props: ["to"], template: '<a :href="to"><slot /></a>' },
      },
    },
  });
}

describe("Recipe discovery page (US10)", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.stubEnv("VITE_SPOONACULAR_API_KEY", "test-key");

    searchMock.mockReset();
    getByIdMock.mockReset();

    getByIdMock.mockImplementation(async (id: string) => {
      if (id === recipe.id) return completeRecipe;

      throw new Error(`Unexpected recipe ID: ${id}`);
    });
  });
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("shows the pantry products that will be used in the search", () => {
    addPantryProducts("Rice", "Tomato");

    const wrapper = mountPage();
    const ingredients = wrapper.findAll('[data-testid="recipe-pantry-ingredient"]');

    expect(ingredients.map((item) => item.text())).toEqual(["Rice", "Tomato"]);
  });

  it("asks the user to add products when the pantry is empty", () => {
    const wrapper = mountPage();

    expect(wrapper.find('[data-testid="recipe-pantry-empty"]').exists()).toBe(true);
    expect(
      wrapper.get('[data-testid="recipe-search"]').attributes("disabled"),
    ).toBeDefined();
  });

  it("searches recipes with the current pantry stock", async () => {
    addPantryProducts("Rice", "Tomato");
    searchMock.mockResolvedValue([recipe]);

    const wrapper = mountPage();
    await wrapper.get('[data-testid="recipe-search"]').trigger("click");
    await flushPromises();

    expect(searchMock).toHaveBeenCalledWith(
      expect.objectContaining({ ingredients: ["Rice", "Tomato"] }),
    );
  });

  describe("profile dietary lifestyle", () => {
    it.each([
      ["Vegetarian", ["vegetarian"]],
      ["Vegan", ["vegan"]],
    ])("only searches %s recipes for a %s profile", async (lifestyle, diets) => {
      addPantryProducts("Rice");
      setActiveProfile(lifestyle, ["Peanut"]);
      searchMock.mockResolvedValue([recipe]);

      const wrapper = mountPage();
      await wrapper.get('[data-testid="recipe-search"]').trigger("click");
      await flushPromises();

      expect(searchMock).toHaveBeenCalledWith(
        expect.objectContaining({ diets, intolerances: ["Peanut"] }),
      );
      expect(wrapper.get('[data-testid="recipe-diet"]').text()).toBe(`Diet: ${lifestyle}`);
    });

    it("does not filter by diet when the profile has no dietary lifestyle", async () => {
      addPantryProducts("Rice");
      setActiveProfile("None");
      searchMock.mockResolvedValue([recipe]);

      const wrapper = mountPage();
      await wrapper.get('[data-testid="recipe-search"]').trigger("click");
      await flushPromises();

      expect(searchMock).toHaveBeenCalledWith(expect.objectContaining({ diets: [] }));
      expect(wrapper.find('[data-testid="recipe-diet"]').exists()).toBe(false);
    });

    it("keeps the active profile's results when the previous search fails late", async () => {
      addPantryProducts("Rice");
      setActiveProfile("None");

      const profileStore = useProfileStore();
      const veganProfile = profileStore.createProfile({
        name: "Vegan household",
        servingCount: 2,
        dietaryLifestyle: "Vegan",
        allergies: ["Peanuts"],
        noAllergies: false,
        excludedIngredients: ["Onion"],
        noExcludedIngredients: false,
      });

      let rejectPreviousSearch: (error: Error) => void = () => { };
      const previousSearch = new Promise<RecipeType[]>((_, reject) => {
        rejectPreviousSearch = reject;
      });

      searchMock
        .mockReturnValueOnce(previousSearch)
        .mockResolvedValueOnce([{ ...recipe, title: "Vegan rice" }]);

      const wrapper = mountPage();

      try {
        await wrapper.get('[data-testid="recipe-search"]').trigger("click");
        expect(searchMock).toHaveBeenCalledTimes(1);

        profileStore.setActiveProfile(veganProfile.id);
        await flushPromises();

        expect(searchMock).toHaveBeenCalledTimes(2);
        expect(searchMock).toHaveBeenNthCalledWith(2, expect.objectContaining({
          diets: ["vegan"],
          intolerances: ["Peanuts"],
          excludeIngredients: ["Onion"],
        }));
        expect(wrapper.get('[data-testid="recipe-card-title"]').text())
          .toBe("Vegan rice");

        rejectPreviousSearch(new Error("Previous search failed"));
        await flushPromises();

        expect(wrapper.find('[data-testid="recipe-error"]').exists()).toBe(false);
        expect(wrapper.get('[data-testid="recipe-card-title"]').text())
          .toBe("Vegan rice");
      } finally {
        wrapper.unmount();
      }
    });
  });

  it("shows a loading state while recipes are being fetched", async () => {
    addPantryProducts("Rice");
    let resolveSearch: (value: RecipeType[]) => void = () => { };
    searchMock.mockReturnValue(
      new Promise<RecipeType[]>((resolve) => {
        resolveSearch = resolve;
      }),
    );

    const wrapper = mountPage();
    await wrapper.get('[data-testid="recipe-search"]').trigger("click");

    expect(wrapper.find('[data-testid="recipe-loading"]').exists()).toBe(true);

    resolveSearch([recipe]);
    await flushPromises();

    expect(wrapper.find('[data-testid="recipe-loading"]').exists()).toBe(false);
  });

  it("displays the results as cards with name, image and summary", async () => {
    addPantryProducts("Rice");
    searchMock.mockResolvedValue([recipe]);

    const wrapper = mountPage();
    await wrapper.get('[data-testid="recipe-search"]').trigger("click");
    await flushPromises();

    const cards = wrapper.findAll('[data-testid="recipe-card"]');
    expect(cards).toHaveLength(1);
    expect(cards[0]!.get('[data-testid="recipe-card-title"]').text()).toBe("Tomato rice");
    expect(cards[0]!.get('[data-testid="recipe-card-image"]').attributes("src")).toBe(
      recipe.image,
    );
    expect(cards[0]!.get('[data-testid="recipe-card-summary"]').text()).toBe(
      "A quick and easy dish.",
    );
  });

  it("shows which pantry ingredients are used and what is missing", async () => {
    addPantryProducts("Rice", "Tomato");
    searchMock.mockResolvedValue([recipe]);

    const wrapper = mountPage();
    await wrapper.get('[data-testid="recipe-search"]').trigger("click");
    await flushPromises();

    const card = wrapper.get('[data-testid="recipe-card"]');
    expect(card.get('[data-testid="recipe-card-used"]').text()).toBe(
      "Uses 2 of your ingredients",
    );
    expect(card.get('[data-testid="recipe-card-missing"]').text()).toBe(
      "Missing 2: onion, garlic",
    );
    expect(card.find('[data-testid="recipe-card-nothing-missing"]').exists()).toBe(false);
  });

  it("shows the pantry match percentage and updates it when an ingredient is added", async () => {
    addPantryProducts("Rice", "Tomato");
    searchMock.mockResolvedValue([recipe]);

    const wrapper = mountPage();

    try {
      await wrapper.get('[data-testid="recipe-search"]').trigger("click");
      await flushPromises();

      const overlap = wrapper.get('[data-testid="recipe-card-overlap"]');
      expect(overlap.text()).toBe("50% pantry match");

      addPantryProducts("Rice", "Tomato", "Onion");
      await flushPromises();

      expect(overlap.text()).toBe("75% pantry match");
    } finally {
      wrapper.unmount();
    }
  });

  it("trusts Spoonacular's match over the ingredient name", async () => {
    addPantryProducts("Egg");
    searchMock.mockResolvedValue([
      {
        ...recipe,
        ingredients: [
          { id: 1123, name: "eggs", inPantry: true },
          { id: 11209, name: "eggplant", inPantry: false },
        ],
      },
    ]);

    const wrapper = mountPage();
    await wrapper.get('[data-testid="recipe-search"]').trigger("click");
    await flushPromises();

    const card = wrapper.get('[data-testid="recipe-card"]');
    expect(card.get('[data-testid="recipe-card-used"]').text()).toBe(
      "Uses 1 of your ingredients",
    );
    expect(card.get('[data-testid="recipe-card-missing"]').text()).toBe(
      "Missing 1: eggplant",
    );
  });

  it("tells the user when nothing needs to be bought", async () => {
    addPantryProducts("Rice", "Tomato");
    searchMock.mockResolvedValue([
      {
        ...recipe,
        ingredients: [
          { name: "rice", inPantry: true },
          { name: "tomato", inPantry: true },
        ],
      },
    ]);

    const wrapper = mountPage();
    await wrapper.get('[data-testid="recipe-search"]').trigger("click");
    await flushPromises();

    const card = wrapper.get('[data-testid="recipe-card"]');
    expect(card.find('[data-testid="recipe-card-missing"]').exists()).toBe(false);
    expect(card.get('[data-testid="recipe-card-nothing-missing"]').text()).toBe(
      "Nothing to buy",
    );
  });

  it("asks where to save a recipe before adding it to the recipe book", async () => {
    addPantryProducts("Rice");
    searchMock.mockResolvedValue([recipe]);

    const wrapper = mountPage();
    await wrapper.get('[data-testid="recipe-search"]').trigger("click");
    await flushPromises();
    await wrapper.get('[data-testid="recipe-card-save"]').trigger("click");
    await flushPromises();

    expect(document.body.textContent).toContain("Save recipe");
    expect(useRecipeBookStore().recipes).toHaveLength(0);
    expect(document.body.querySelector('[data-testid="save-without-collection"]')).not.toBeNull();
    wrapper.unmount();
  });

  it("saves a recipe without a collection when requested", async () => {
    addPantryProducts("Rice");
    searchMock.mockResolvedValue([recipe]);
    getByIdMock.mockResolvedValue(recipe);

    const wrapper = mountPage();
    await wrapper.get('[data-testid="recipe-search"]').trigger("click");
    await flushPromises();
    await wrapper.get('[data-testid="recipe-card-save"]').trigger("click");
    await flushPromises();
    document.body.querySelector<HTMLButtonElement>('[data-testid="save-without-collection"]')!.click();
    await flushPromises();

    expect(useRecipeBookStore().recipes.map(({ id }) => id)).toEqual([recipe.id]);
    expect(useRecipeBookStore().collections).toHaveLength(0);
    expect(wrapper.find('[data-testid="recipe-card-saved"]').exists()).toBe(true);
    wrapper.unmount();
  });

  it("saves a recipe directly into an existing collection", async () => {
    addPantryProducts("Rice");
    searchMock.mockResolvedValue([recipe]);
    const collection = useRecipeBookStore().createCollection("Weeknight meals");

    const wrapper = mountPage();
    await wrapper.get('[data-testid="recipe-search"]').trigger("click");
    await flushPromises();
    await wrapper.get('[data-testid="recipe-card-save"]').trigger("click");
    await flushPromises();
    document.body.querySelector<HTMLButtonElement>(`[data-testid="select-collection-${collection.id}"]`)!.click();
    await flushPromises();

    expect(useRecipeBookStore().recipes.map(({ id }) => id)).toEqual([recipe.id]);
    expect(collection.recipeIds).toContain(recipe.id);
    wrapper.unmount();
  });

  it("creates a collection and saves the recipe into it in one flow", async () => {
    addPantryProducts("Rice");
    searchMock.mockResolvedValue([recipe]);

    const wrapper = mountPage();
    await wrapper.get('[data-testid="recipe-search"]').trigger("click");
    await flushPromises();
    await wrapper.get('[data-testid="recipe-card-save"]').trigger("click");
    await flushPromises();
    document.body.querySelector<HTMLButtonElement>('[data-testid="create-collection-from-save"]')!.click();
    await flushPromises();

    const nameInput = document.body.querySelector<HTMLInputElement>('[data-testid="collection-name-input"]')!;
    nameInput.value = "Meal prep";
    nameInput.dispatchEvent(new Event("input"));
    await flushPromises();
    document.body.querySelector<HTMLButtonElement>('[data-testid="create-collection-dialog"] button[type="submit"]')!.click();
    await flushPromises();

    const store = useRecipeBookStore();
    expect(store.recipes.map(({ id }) => id)).toEqual([recipe.id]);
    expect(store.collections).toHaveLength(1);
    expect(store.collections[0]!.name).toBe("Meal prep");
    expect(store.collections[0]!.recipeIds).toContain(recipe.id);
    wrapper.unmount();
  });

  describe("save recipe destination flow", () => {
    async function openSaveDialog() {
      addPantryProducts("Rice");
      searchMock.mockResolvedValue([recipe]);

      const wrapper = mountPage();
      await wrapper.get('[data-testid="recipe-search"]').trigger("click");
      await flushPromises();
      await wrapper.get('[data-testid="recipe-card-save"]').trigger("click");
      await flushPromises();

      return wrapper;
    }

    function clickDialogElement(selector: string) {
      const element = document.body.querySelector<HTMLButtonElement>(selector);
      expect(element, `Expected ${selector} to exist`).not.toBeNull();
      element!.click();
    }

    function enterCollectionName(name: string) {
      const input = document.body.querySelector<HTMLInputElement>(
        '[data-testid="collection-name-input"]',
      );
      expect(input).not.toBeNull();
      input!.value = name;
      input!.dispatchEvent(new Event("input"));
    }

    it("does not save the recipe just by opening the destination dialog", async () => {
      const wrapper = await openSaveDialog();

      expect(useRecipeBookStore().recipes).toHaveLength(0);
      expect(wrapper.find('[data-testid="recipe-card-save"]').exists()).toBe(true);
      wrapper.unmount();
    });

    it("does not save the recipe when the destination dialog is dismissed", async () => {
      const wrapper = await openSaveDialog();

      clickDialogElement('[data-testid="collection-selector-dialog"] [data-slot="dialog-close"]');
      await flushPromises();

      expect(useRecipeBookStore().recipes).toHaveLength(0);
      expect(wrapper.find('[data-testid="recipe-card-save"]').exists()).toBe(true);
      wrapper.unmount();
    });

    it("shows all existing collections as save destinations", async () => {
      const store = useRecipeBookStore();
      const first = store.createCollection("Weeknight meals");
      const second = store.createCollection("Meal prep");
      const wrapper = await openSaveDialog();

      expect(document.body.querySelector(`[data-testid="select-collection-${first.id}"]`)).not.toBeNull();
      expect(document.body.querySelector(`[data-testid="select-collection-${second.id}"]`)).not.toBeNull();
      expect(document.body.textContent).toContain("Tomato rice");
      wrapper.unmount();
    });

    it("saves the recipe only in the selected collection", async () => {
      const store = useRecipeBookStore();
      const selected = store.createCollection("Weeknight meals");
      const other = store.createCollection("Desserts");
      const wrapper = await openSaveDialog();

      clickDialogElement(`[data-testid="select-collection-${selected.id}"]`);
      await flushPromises();

      expect(store.recipes.map(({ id }) => id)).toEqual([recipe.id]);
      expect(selected.recipeIds).toEqual([recipe.id]);
      expect(other.recipeIds).toEqual([]);
      wrapper.unmount();
    });

    it("saves a recipe without assigning it to any collection", async () => {
      const store = useRecipeBookStore();
      store.createCollection("Weeknight meals");
      const wrapper = await openSaveDialog();

      clickDialogElement('[data-testid="save-without-collection"]');
      await flushPromises();

      expect(store.recipes.map(({ id }) => id)).toEqual([recipe.id]);
      expect(store.collections.every((collection) => collection.recipeIds.length === 0)).toBe(true);
      wrapper.unmount();
    });

    it("creates a collection and saves the recipe into the new collection", async () => {
      const wrapper = await openSaveDialog();
      const store = useRecipeBookStore();

      clickDialogElement('[data-testid="create-collection-from-save"]');
      await flushPromises();
      enterCollectionName("  Meal prep  ");
      await flushPromises();
      clickDialogElement('[data-testid="create-collection-dialog"] button[type="submit"]');
      await flushPromises();

      expect(store.recipes.map(({ id }) => id)).toEqual([recipe.id]);
      expect(store.collections).toHaveLength(1);
      expect(store.collections[0]!.name).toBe("Meal prep");
      expect(store.collections[0]!.recipeIds).toEqual([recipe.id]);
      expect(wrapper.find('[data-testid="recipe-card-saved"]').exists()).toBe(true);
      wrapper.unmount();
    });

    it("does not save a recipe when creating a collection is cancelled", async () => {
      const wrapper = await openSaveDialog();

      clickDialogElement('[data-testid="create-collection-from-save"]');
      await flushPromises();
      const cancelButton = [...document.body.querySelectorAll("button")]
        .find((button) => button.textContent?.includes("Cancel"));
      expect(cancelButton).toBeDefined();
      (cancelButton as HTMLButtonElement).click();
      await flushPromises();

      expect(useRecipeBookStore().recipes).toHaveLength(0);
      expect(useRecipeBookStore().collections).toHaveLength(0);
      expect(wrapper.find('[data-testid="recipe-card-save"]').exists()).toBe(true);
      wrapper.unmount();
    });

    it("does not save a recipe when the collection name is blank", async () => {
      const wrapper = await openSaveDialog();

      clickDialogElement('[data-testid="create-collection-from-save"]');
      await flushPromises();
      clickDialogElement('[data-testid="create-collection-dialog"] button[type="submit"]');
      await flushPromises();

      expect(document.body.textContent).toContain("Enter a collection name.");
      expect(useRecipeBookStore().recipes).toHaveLength(0);
      expect(useRecipeBookStore().collections).toHaveLength(0);
      wrapper.unmount();
    });

    it("does not save the recipe when the collection name already exists", async () => {
      const store = useRecipeBookStore();
      store.createCollection("Meal prep");
      const wrapper = await openSaveDialog();

      clickDialogElement('[data-testid="create-collection-from-save"]');
      await flushPromises();
      enterCollectionName("meal prep");
      await flushPromises();
      clickDialogElement('[data-testid="create-collection-dialog"] button[type="submit"]');
      await flushPromises();

      expect(document.body.textContent).toContain("A collection with this name already exists.");
      expect(store.recipes).toHaveLength(0);
      expect(store.collections).toHaveLength(1);
      expect(wrapper.find('[data-testid="recipe-card-save"]').exists()).toBe(true);
      wrapper.unmount();
    });

    it("keeps the creation dialog open after a duplicate-name error", async () => {
      useRecipeBookStore().createCollection("Meal prep");
      const wrapper = await openSaveDialog();

      clickDialogElement('[data-testid="create-collection-from-save"]');
      await flushPromises();
      enterCollectionName("Meal prep");
      await flushPromises();
      clickDialogElement('[data-testid="create-collection-dialog"] button[type="submit"]');
      await flushPromises();

      expect(document.body.querySelector('[data-testid="create-collection-dialog"]')).not.toBeNull();
      expect(document.body.textContent).toContain("A collection with this name already exists.");
      wrapper.unmount();
    });

    it("does not show the save action again after a recipe is saved", async () => {
      const wrapper = await openSaveDialog();

      clickDialogElement('[data-testid="save-without-collection"]');
      await flushPromises();

      expect(wrapper.find('[data-testid="recipe-card-save"]').exists()).toBe(false);
      expect(wrapper.find('[data-testid="recipe-card-saved"]').exists()).toBe(true);
      wrapper.unmount();
    });

    it('does not duplicate a recipe when it is already saved', async () => {
      const store = useRecipeBookStore();

      await store.saveRecipe(recipe);

      addPantryProducts("Rice");
      searchMock.mockResolvedValue([recipe]);

      const wrapper = mountPage();
      await wrapper.get('[data-testid="recipe-search"]').trigger("click");
      await flushPromises();

      expect(wrapper.find('[data-testid="recipe-card-save"]').exists()).toBe(false);
      expect(wrapper.find('[data-testid="recipe-card-saved"]').exists()).toBe(true);
      expect(store.recipes).toHaveLength(1);
      wrapper.unmount();
    });

    it("updates the recipe book count after saving", async () => {
      const wrapper = await openSaveDialog();

      clickDialogElement('[data-testid="save-without-collection"]');
      await flushPromises();

      expect(wrapper.get('[data-testid="recipe-book-link"]').text()).toContain("My Recipe Book (1)");
      wrapper.unmount();
    });

    it("allows different recipes to be saved into the same collection", async () => {
      const store = useRecipeBookStore();
      const collection = store.createCollection("Weeknight meals");

      const secondRecipe: RecipeType = {
        ...recipe,
        id: "43",
        title: "Vegetable soup",
      };

      searchMock.mockResolvedValue([recipe, secondRecipe]);

      getByIdMock.mockImplementation(async (id: string) => {
        if (id === recipe.id) return recipe;
        if (id === secondRecipe.id) return secondRecipe;

        throw new Error(`Unexpected recipe ID: ${id}`);
      });

      addPantryProducts("Rice");

      const wrapper = mountPage();
      await wrapper.get('[data-testid="recipe-search"]').trigger("click");
      await flushPromises();

      await wrapper.findAll('[data-testid="recipe-card-save"]')[0]!.trigger("click");
      await flushPromises();
      clickDialogElement(`[data-testid="select-collection-${collection.id}"]`);
      await flushPromises();

      await wrapper.findAll('[data-testid="recipe-card-save"]')[0]!.trigger("click");
      await flushPromises();
      clickDialogElement(`[data-testid="select-collection-${collection.id}"]`);
      await flushPromises();

      expect(store.recipes.map(({ id }) => id)).toEqual([recipe.id, secondRecipe.id]);
      expect(collection.recipeIds).toEqual([recipe.id, secondRecipe.id]);
      wrapper.unmount();
    });
  });

  it("links each card to the recipe details page", async () => {
    addPantryProducts("Rice");
    searchMock.mockResolvedValue([recipe]);

    const wrapper = mountPage();
    await wrapper.get('[data-testid="recipe-search"]').trigger("click");
    await flushPromises();

    expect(wrapper.get('[data-testid="recipe-card-link"]').attributes("href")).toBe(
      "/recipes/42",
    );
  });

  it("keeps the last results when the user comes back to the page", async () => {
    addPantryProducts("Rice");
    searchMock.mockResolvedValue([recipe]);

    const first = mountPage();
    await first.get('[data-testid="recipe-search"]').trigger("click");
    await flushPromises();
    first.unmount();

    const second = mountPage();

    expect(second.findAll('[data-testid="recipe-card"]')).toHaveLength(1);
    expect(searchMock).toHaveBeenCalledTimes(1);
  });

  describe("add missing ingredients to the shopping list (US55)", () => {
    async function searchWith(recipes: RecipeType[]) {
      addPantryProducts("Rice", "Tomato");
      searchMock.mockResolvedValue(recipes);

      const wrapper = mountPage();
      await wrapper.get('[data-testid="recipe-search"]').trigger("click");
      await flushPromises();

      return wrapper;
    }

    it("adds only the missing ingredients, unchecked, with quantity and unit", async () => {
      const wrapper = await searchWith([recipe]);

      await wrapper.get('[data-testid="recipe-card-add-missing"]').trigger("click");

      expect(useShoppingListStore().items).toMatchObject([
        { name: "onion", quantity: 1, unit: "", checked: false },
        { name: "garlic", quantity: 2, unit: "cloves", checked: false },
      ]);
    });

    it("confirms that the shopping list was updated", async () => {
      const wrapper = await searchWith([recipe]);

      await wrapper.get('[data-testid="recipe-card-add-missing"]').trigger("click");

      expect(wrapper.get('[data-testid="recipe-shopping-list-message"]').text()).toContain(
        "Shopping list updated: 2 ingredients added.",
      );
    });

    it("updates the quantity instead of duplicating items when added again", async () => {
      const wrapper = await searchWith([recipe]);
      const button = wrapper.get('[data-testid="recipe-card-add-missing"]');

      await button.trigger("click");
      await button.trigger("click");

      const items = useShoppingListStore().items;
      expect(items).toHaveLength(2);
      expect(items[1]).toMatchObject({ name: "garlic", quantity: 4 });
      expect(wrapper.get('[data-testid="recipe-shopping-list-message"]').text()).toContain(
        "Shopping list updated: 0 ingredients added, 2 already on the list updated.",
      );
    });

    it("disables the action when no ingredients are missing", async () => {
      const wrapper = await searchWith([
        { ...recipe, ingredients: [{ name: "rice", inPantry: true }] },
      ]);

      expect(
        wrapper.get('[data-testid="recipe-card-add-missing"]').attributes("disabled"),
      ).toBeDefined();
      expect(wrapper.find('[data-testid="recipe-card-nothing-missing"]').exists()).toBe(true);
    });
  });

  describe("prioritize recipes with expiring ingredients (US23)", () => {
    const withoutExpiring: RecipeType = {
      ...recipe,
      id: "1",
      title: "Plain rice",
      ingredients: [{ id: 1, name: "rice", inPantry: true }],
    };
    const withExpiring: RecipeType = {
      ...recipe,
      id: "2",
      title: "Milk pudding",
      ingredients: [
        { id: 1077, name: "whole milk", inPantry: true },
        { id: 1, name: "rice", inPantry: true },
      ],
    };

    async function searchWith(recipes: RecipeType[]) {
      addPantryProductsExpiring([
        { name: "Rice", expiresInDays: 30 },
        { name: "Milk", expiresInDays: 1 },
      ]);
      searchMock.mockResolvedValue(recipes);

      const wrapper = mountPage();
      await wrapper.get('[data-testid="recipe-search"]').trigger("click");
      await flushPromises();

      return wrapper;
    }

    it("ranks recipes that use ingredients expiring within 48 hours first", async () => {
      const wrapper = await searchWith([withoutExpiring, withExpiring]);

      const titles = wrapper
        .findAll('[data-testid="recipe-card-title"]')
        .map((title) => title.text());

      expect(titles).toEqual(["Milk pudding", "Plain rice"]);
    });

    it("sorts by pantry match when selected and restores the default order", async () => {
      const lowerMatch: RecipeType = {
        ...withExpiring,
        ingredients: [
          ...withExpiring.ingredients,
          { name: "garlic", inPantry: false },
        ],
      };

      const wrapper = await searchWith([withoutExpiring, lowerMatch]);

      try {
        const sort = wrapper.get<HTMLSelectElement>('[data-testid="recipe-sort"]');
        const titles = () => wrapper
          .findAll('[data-testid="recipe-card-title"]')
          .map((title) => title.text());

        expect(sort.element.value).toBe("expiring");
        expect(titles()).toEqual(["Milk pudding", "Plain rice"]);

        await sort.setValue("overlap");
        expect(titles()).toEqual(["Plain rice", "Milk pudding"]);

        await sort.setValue("expiring");
        expect(titles()).toEqual(["Milk pudding", "Plain rice"]);
      } finally {
        wrapper.unmount();
      }
    });

    it("marks them with a badge and shows which expiring ingredients they use", async () => {
      const wrapper = await searchWith([withoutExpiring, withExpiring]);
      const [first, second] = wrapper.findAll('[data-testid="recipe-card"]');

      expect(first!.get('[data-testid="recipe-card-expiring"]').text()).toContain(
        "Use soon",
      );
      expect(first!.get('[data-testid="recipe-card-expiring"]').text()).toContain(
        "Uses expiring: whole milk",
      );
      expect(second!.find('[data-testid="recipe-card-expiring"]').exists()).toBe(false);
    });

    it("still shows recipes without expiring ingredients, in their original order", async () => {
      const other: RecipeType = { ...withoutExpiring, id: "3", title: "Rice bowl" };
      const wrapper = await searchWith([withoutExpiring, other, withExpiring]);

      const titles = wrapper
        .findAll('[data-testid="recipe-card-title"]')
        .map((title) => title.text());

      expect(titles).toEqual(["Milk pudding", "Plain rice", "Rice bowl"]);
    });

    it("marks an expiring product even when Spoonacular did not match it", async () => {
      addPantryProductsExpiring([{ name: "Chicken", expiresInDays: 1 }]);
      searchMock.mockResolvedValue([
        {
          ...recipe,
          title: "Easy Chicken Pot Pie",
          ingredients: [
            { id: 5006, name: "boned chicken", inPantry: false },
            { id: 6016, name: "cream of chicken", inPantry: false },
          ],
        },
      ]);

      const wrapper = mountPage();
      await wrapper.get('[data-testid="recipe-search"]').trigger("click");
      await flushPromises();

      const card = wrapper.get('[data-testid="recipe-card"]');
      expect(card.get('[data-testid="recipe-card-used"]').text()).toBe(
        "Uses 1 of your ingredients",
      );
      expect(card.get('[data-testid="recipe-card-missing"]').text()).toBe(
        "Missing 1: cream of chicken",
      );
      expect(card.get('[data-testid="recipe-card-expiring"]').text()).toContain(
        "Uses expiring: boned chicken",
      );
    });

    it("also searches recipes for the expiring products and shows them first", async () => {
      addPantryProductsExpiring([
        { name: "Rice", expiresInDays: 30 },
        { name: "Chicken breast", expiresInDays: 1 },
      ]);
      const chickenRecipe: RecipeType = {
        ...recipe,
        id: "9",
        title: "Chicken curry",
        ingredients: [{ id: 5062, name: "chicken breasts", inPantry: true }],
      };
      searchMock.mockImplementation(async ({ ingredients }) =>
        ingredients.length === 1 ? [chickenRecipe] : [withoutExpiring],
      );

      const wrapper = mountPage();
      await wrapper.get('[data-testid="recipe-search"]').trigger("click");
      await flushPromises();

      expect(searchMock).toHaveBeenCalledWith(
        expect.objectContaining({ ingredients: ["Chicken breast"], number: 6 }),
      );
      expect(searchMock).toHaveBeenCalledWith(
        expect.objectContaining({ ingredients: ["Rice", "Chicken breast"], number: 12 }),
      );

      const titles = wrapper
        .findAll('[data-testid="recipe-card-title"]')
        .map((title) => title.text());
      expect(titles).toEqual(["Chicken curry", "Plain rice"]);
    });

    it("does not repeat a recipe returned by both searches", async () => {
      const wrapper = await searchWith([withExpiring, withoutExpiring]);

      expect(searchMock).toHaveBeenCalledTimes(2);
      expect(wrapper.findAll('[data-testid="recipe-card"]')).toHaveLength(2);
    });

    it("makes a single search when nothing is about to expire", async () => {
      addPantryProductsExpiring([{ name: "Milk", expiresInDays: 5 }]);
      searchMock.mockResolvedValue([withExpiring]);

      const wrapper = mountPage();
      await wrapper.get('[data-testid="recipe-search"]').trigger("click");
      await flushPromises();

      expect(searchMock).toHaveBeenCalledTimes(1);
    });

    it("does not mark products that expire later than 48 hours", async () => {
      addPantryProductsExpiring([{ name: "Milk", expiresInDays: 5 }]);
      searchMock.mockResolvedValue([withExpiring]);

      const wrapper = mountPage();
      await wrapper.get('[data-testid="recipe-search"]').trigger("click");
      await flushPromises();

      expect(wrapper.find('[data-testid="recipe-card-expiring"]').exists()).toBe(false);
    });
  });

  it("shows a message and lets the user retry when there are no results", async () => {
    addPantryProducts("Rice");
    searchMock.mockResolvedValueOnce([]).mockResolvedValueOnce([recipe]);

    const wrapper = mountPage();
    await wrapper.get('[data-testid="recipe-search"]').trigger("click");
    await flushPromises();

    expect(wrapper.get('[data-testid="recipe-no-results"]').text())
      .toContain("We could not find recipes that match your pantry right now.");

    await wrapper.get('[data-testid="recipe-retry"]').trigger("click");
    await flushPromises();

    expect(searchMock).toHaveBeenCalledTimes(2);
    expect(wrapper.findAll('[data-testid="recipe-card"]')).toHaveLength(1);
  });

  it("explains that an empty search used the active profile restrictions", async () => {
    addPantryProducts("Rice");
    setActiveProfile("Vegan", ["Peanuts"]);
    searchMock.mockResolvedValueOnce([]);

    const wrapper = mountPage();

    try {
      await wrapper.get('[data-testid="recipe-search"]').trigger("click");
      await flushPromises();

      expect(wrapper.get('[data-testid="recipe-no-results"]').text())
        .toContain("No recipes matched your pantry ingredients and the active profile's dietary restrictions.");
      expect(wrapper.find('[data-testid="recipe-error"]').exists()).toBe(false);
    } finally {
      wrapper.unmount();
    }
  });

  it("shows a message and lets the user retry when the API is unavailable", async () => {
    addPantryProducts("Rice");
    searchMock
      .mockRejectedValueOnce(new Error("Spoonacular request failed with status 503."))
      .mockResolvedValueOnce([recipe]);

    const wrapper = mountPage();
    await wrapper.get('[data-testid="recipe-search"]').trigger("click");
    await flushPromises();

    expect(wrapper.get('[data-testid="recipe-error"]').text()).toContain(
      "We could not load recipes right now",
    );

    await wrapper.get('[data-testid="recipe-retry"]').trigger("click");
    await flushPromises();

    expect(wrapper.find('[data-testid="recipe-error"]').exists()).toBe(false);
    expect(wrapper.findAll('[data-testid="recipe-card"]')).toHaveLength(1);
  });

  it("explains when the daily API limit has been reached", async () => {
    addPantryProducts("Rice");
    searchMock.mockRejectedValue(
      new SpoonacularApiError("Spoonacular request failed with status 402.", 402),
    );

    const wrapper = mountPage();
    await wrapper.get('[data-testid="recipe-search"]').trigger("click");
    await flushPromises();

    expect(wrapper.get('[data-testid="recipe-error"]').text()).toContain(
      "The daily limit of recipe searches has been reached",
    );
  });

  it("shows a configuration message when the API key is missing", async () => {
    vi.stubEnv("VITE_SPOONACULAR_API_KEY", "");
    addPantryProducts("Rice");

    const wrapper = mountPage();
    await wrapper.get('[data-testid="recipe-search"]').trigger("click");
    await flushPromises();

    expect(searchMock).not.toHaveBeenCalled();
    expect(wrapper.get('[data-testid="recipe-error"]').text()).toContain(
      "not configured",
    );
  });

  it("recalculates the pantry match when a matched ingredient is removed", async () => {
    addPantryProducts("Rice", "Tomato");
    searchMock.mockResolvedValue([recipe]);

    const wrapper = mountPage();

    try {
      await wrapper.get('[data-testid="recipe-search"]').trigger("click");
      await flushPromises();

      const card = wrapper.get('[data-testid="recipe-card"]');
      expect(card.get('[data-testid="recipe-card-overlap"]').text())
        .toBe("50% pantry match");

      addPantryProducts("Rice");
      await flushPromises();

      expect(card.get('[data-testid="recipe-card-overlap"]').text())
        .toBe("25% pantry match");
      expect(card.get('[data-testid="recipe-card-missing"]').text())
        .toContain("tomatoes");
      expect(searchMock).toHaveBeenCalledTimes(1);
    } finally {
      wrapper.unmount();
    }
  });
});