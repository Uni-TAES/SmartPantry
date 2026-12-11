import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { flushPromises, mount } from "@vue/test-utils";
import { createPinia, setActivePinia } from "pinia";

import SousChef from "../SousChef.vue";
import { usePantryStore } from "@/stores/pantry";
import { useProfileStore } from "@/stores/profile";
import { generateGeminiRecipe } from "@/services/gemini-recipe";

import { useRecipeBookStore } from "@/stores/recipeBook";
import { CreateCollectionDialog, RecipeCollectionSelector } from "@/components/recipe-book";

vi.mock("@/services/gemini-recipe", () => ({
    generateGeminiRecipe: vi.fn<typeof generateGeminiRecipe>(),
}));

beforeEach(() => {
    vi.mocked(generateGeminiRecipe).mockReset();
    vi.stubEnv("VITE_GEMINI_API_KEY", "fake-test-key");
});

afterEach(() => vi.unstubAllEnvs());

it("generates and displays a recipe from the selected ingredients and active profile", async () => {
    const pinia = createPinia();
    setActivePinia(pinia);

    const profileStore = useProfileStore();
    profileStore.createProfile({
        name: "Test household",
        servingCount: 4,
        dietaryLifestyle: "Vegan",
        allergies: ["Peanuts"],
        noAllergies: false,
        excludedIngredients: ["Onion"],
        noExcludedIngredients: false,
        isDefault: false,
    });

    const pantryStore = usePantryStore();
    for (const name of ["Rice", "Carrots"]) {
        pantryStore.addProduct({
            name,
            storage: "Pantry",
            quantity: "1",
            measurementUnit: "unit",
            expirationDate: null,
        });
    }

    vi.mocked(generateGeminiRecipe).mockResolvedValueOnce({
        status: "generated",
        recipe: {
            title: "Lemon rice",
            servings: 2,
            preparationTime: 5,
            cookingTime: 15,
            ingredients: [{ name: "Rice", quantity: 150, unit: "g" }],
            instructions: ["Cook the rice."],
        },
    });

    const wrapper = mount(SousChef, { global: { plugins: [pinia] } });

    try {
        const button = wrapper.get<HTMLButtonElement>('[data-testid="sous-chef-generate"]');
        expect(button.element.disabled).toBe(true);

        const rice = pantryStore.products.find((product) => product.name === "Rice")!;
        await wrapper.get(`[data-testid="sous-chef-ingredient-${rice.id}"]`).setValue(true);
        const servingsInput = wrapper.get<HTMLInputElement>('[data-testid="sous-chef-servings"]');

        expect(servingsInput.element.value).toBe("4");

        await servingsInput.setValue("0");
        expect(button.element.disabled).toBe(true);

        await servingsInput.setValue("2");
        expect(button.element.disabled).toBe(false);

        await button.trigger("click");
        await flushPromises();

        expect(generateGeminiRecipe).toHaveBeenCalledExactlyOnceWith({
            ingredients: ["Rice"],
            servings: 2,
            dietaryLifestyle: "Vegan",
            allergies: ["Peanuts"],
            excludedIngredients: ["Onion"],
        }, "fake-test-key");

        expect(profileStore.profiles[0]?.servingCount).toBe(4);

        const result = wrapper.get('[data-testid="sous-chef-result"]');
        expect(result.text()).toContain("Lemon rice");
        expect(result.text()).toContain("2 servings");
        expect(result.text()).toContain("Cook the rice.");
    } finally {
        wrapper.unmount();
    }


});

it.each([
    {
        label: "a timeout",
        error: new DOMException("The operation timed out.", "TimeoutError"),
        message: "Recipe generation timed out.",
    },
    {
        label: "a provider failure",
        error: new Error("Gemini request failed (502)."),
        message: "Could not generate the recipe.",
    },
])("retries after $label with the same ingredients and servings", async ({ error, message }) => {
    const pinia = createPinia();
    setActivePinia(pinia);

    const profileStore = useProfileStore();
    profileStore.createProfile({
        name: "Test household",
        servingCount: 4,
        dietaryLifestyle: "Vegan",
        allergies: ["Peanuts"],
        noAllergies: false,
        excludedIngredients: ["Onion"],
        noExcludedIngredients: false,
        isDefault: false,
    });

    const pantryStore = usePantryStore();
    for (const name of ["Rice", "Carrots"]) {
        pantryStore.addProduct({
            name,
            storage: "Pantry",
            quantity: "1",
            measurementUnit: "unit",
            expirationDate: null,
        });
    }

    vi.mocked(generateGeminiRecipe).mockClear();
    vi.mocked(generateGeminiRecipe).mockRejectedValueOnce(error);

    vi.mocked(generateGeminiRecipe).mockResolvedValueOnce({
        status: "generated",
        recipe: {
            title: "Lemon rice",
            servings: 2,
            preparationTime: 5,
            cookingTime: 15,
            ingredients: [{ name: "Rice", quantity: 150, unit: "g" }],
            instructions: ["Cook the rice."],
        },
    });

    const wrapper = mount(SousChef, { global: { plugins: [pinia] } });

    try {
        const button = wrapper.get<HTMLButtonElement>('[data-testid="sous-chef-generate"]');
        expect(button.element.disabled).toBe(true);

        const rice = pantryStore.products.find((product) => product.name === "Rice")!;
        await wrapper.get(`[data-testid="sous-chef-ingredient-${rice.id}"]`).setValue(true);
        const servingsInput = wrapper.get<HTMLInputElement>('[data-testid="sous-chef-servings"]');

        expect(servingsInput.element.value).toBe("4");

        await servingsInput.setValue("0");
        expect(button.element.disabled).toBe(true);

        await servingsInput.setValue("2");
        expect(button.element.disabled).toBe(false);

        await button.trigger("click");
        await flushPromises();

        expect(wrapper.get('[role="alert"]').text()).toContain(message);
        expect(button.text()).toBe("Try again");
        expect(servingsInput.element.value).toBe("2");

        await button.trigger("click");
        await flushPromises();

        expect(generateGeminiRecipe).toHaveBeenCalledTimes(2);
        expect(vi.mocked(generateGeminiRecipe).mock.calls[1]).toEqual(
            vi.mocked(generateGeminiRecipe).mock.calls[0],
        );
        expect(wrapper.find('[role="alert"]').exists()).toBe(false);

        expect(profileStore.profiles[0]?.servingCount).toBe(4);

        const result = wrapper.get('[data-testid="sous-chef-result"]');
        expect(result.text()).toContain("Lemon rice");
        expect(result.text()).toContain("2 servings");
        expect(result.text()).toContain("Cook the rice.");
    } finally {
        wrapper.unmount();
    }


});

it("suggests changing ingredients when no recipe can be made", async () => {
    const pinia = createPinia();
    setActivePinia(pinia);

    useProfileStore().createProfile({
        name: "Test household",
        servingCount: 4,
        dietaryLifestyle: "Vegan",
        allergies: ["Peanuts"],
        noAllergies: false,
        excludedIngredients: ["Onion"],
        noExcludedIngredients: false,
        isDefault: false,
    });

    const pantryStore = usePantryStore();
    pantryStore.addProduct({
        name: "Rice",
        storage: "Pantry",
        quantity: "1",
        measurementUnit: "unit",
        expirationDate: null,
    });

    vi.mocked(generateGeminiRecipe).mockReset();
    vi.mocked(generateGeminiRecipe).mockResolvedValueOnce({ status: "no_recipe" });

    const wrapper = mount(SousChef, { global: { plugins: [pinia] } });

    try {
        const ingredient = wrapper.get<HTMLInputElement>(
            '[data-testid^="sous-chef-ingredient-"]',
        );
        const servingsInput = wrapper.get<HTMLInputElement>(
            '[data-testid="sous-chef-servings"]',
        );
        const button = wrapper.get('[data-testid="sous-chef-generate"]');

        await ingredient.setValue(true);
        await servingsInput.setValue("2");
        await button.trigger("click");
        await flushPromises();

        expect(generateGeminiRecipe).toHaveBeenCalledExactlyOnceWith({
            ingredients: ["Rice"],
            servings: 2,
            dietaryLifestyle: "Vegan",
            allergies: ["Peanuts"],
            excludedIngredients: ["Onion"],
        }, "fake-test-key");
        expect(wrapper.get('[role="alert"]').text()).toContain(
            "Try adding or changing ingredients.",
        );
        expect(wrapper.find('[data-testid="sous-chef-result"]').exists()).toBe(false);
        expect(ingredient.element.checked).toBe(true);
        expect(servingsInput.element.value).toBe("2");
        expect(button.text()).toBe("Generate recipe");
    } finally {
        wrapper.unmount();
    }
});

it("keeps the previous recipe when another generation fails", async () => {
    const pinia = createPinia();
    setActivePinia(pinia);

    useProfileStore().createProfile({
        name: "Test household",
        servingCount: 2,
        dietaryLifestyle: "None",
        allergies: [],
        noAllergies: true,
        excludedIngredients: [],
        noExcludedIngredients: true,
        isDefault: false,
    });

    usePantryStore().addProduct({
        name: "Rice",
        storage: "Pantry",
        quantity: "1",
        measurementUnit: "unit",
        expirationDate: null,
    });

    vi.mocked(generateGeminiRecipe)
        .mockResolvedValueOnce({
            status: "generated",
            recipe: {
                title: "Lemon rice",
                servings: 2,
                preparationTime: 5,
                cookingTime: 15,
                ingredients: [{ name: "Rice", quantity: 150, unit: "g" }],
                instructions: ["Cook the rice."],
            },
        })
        .mockRejectedValueOnce(new Error("Gemini request failed (502)."));

    const wrapper = mount(SousChef, { global: { plugins: [pinia] } });

    try {
        const ingredient = wrapper.get<HTMLInputElement>(
            '[data-testid^="sous-chef-ingredient-"]',
        );
        const button = wrapper.get('[data-testid="sous-chef-generate"]');
        const resultSelector = '[data-testid="sous-chef-result"]';

        await ingredient.setValue(true);
        await button.trigger("click");
        await flushPromises();

        expect(wrapper.get(resultSelector).text()).toContain("Lemon rice");

        await button.trigger("click");
        await flushPromises();

        expect(generateGeminiRecipe).toHaveBeenCalledTimes(2);
        expect(wrapper.get(resultSelector).text()).toContain("Lemon rice");
        expect(wrapper.get('[role="alert"]').text()).toContain(
            "Could not generate the recipe.",
        );
        expect(button.text()).toBe("Try again");
    } finally {
        wrapper.unmount();
    }
});

it("generates an alternative using the request that produced the previous recipe", async () => {
    const pinia = createPinia();
    setActivePinia(pinia);

    useProfileStore().createProfile({
        name: "Test household",
        servingCount: 2,
        dietaryLifestyle: "Vegan",
        allergies: ["Peanuts"],
        noAllergies: false,
        excludedIngredients: ["Onion"],
        noExcludedIngredients: false,
        isDefault: false,
    });

    usePantryStore().addProduct({
        name: "Rice",
        storage: "Pantry",
        quantity: "1",
        measurementUnit: "unit",
        expirationDate: null,
    });

    const firstRecipe = {
        title: "Lemon rice",
        servings: 2,
        preparationTime: 5,
        cookingTime: 15,
        ingredients: [{ name: "Rice", quantity: 150, unit: "g" }],
        instructions: ["Cook the rice with lemon."],
    };

    vi.mocked(generateGeminiRecipe)
        .mockResolvedValueOnce({ status: "generated", recipe: firstRecipe })
        .mockResolvedValueOnce({
            status: "generated",
            recipe: { ...firstRecipe, title: "Herb rice" },
        });

    const wrapper = mount(SousChef, { global: { plugins: [pinia] } });

    try {
        await wrapper.get<HTMLInputElement>(
            '[data-testid^="sous-chef-ingredient-"]',
        ).setValue(true);
        await wrapper.get('[data-testid="sous-chef-preferences"]')
            .setValue("Keep it mild.");
        await wrapper.get('[data-testid="sous-chef-generate"]').trigger("click");
        await flushPromises();

        expect(wrapper.get('[data-testid="sous-chef-result"]').text())
            .toContain("Lemon rice");

        await wrapper.get('[data-testid="sous-chef-servings"]').setValue("4");
        await wrapper.get('[data-testid="sous-chef-preferences"]')
            .setValue("Make it spicy.");

        await wrapper.get('[data-testid="sous-chef-generate-another"]')
            .trigger("click");
        await flushPromises();

        expect(generateGeminiRecipe).toHaveBeenNthCalledWith(2, {
            ingredients: ["Rice"],
            servings: 2,
            dietaryLifestyle: "Vegan",
            allergies: ["Peanuts"],
            excludedIngredients: ["Onion"],
            preferences: "Keep it mild.",
            previousRecipeTitle: "[AI] Lemon rice",
        }, "fake-test-key");

        expect(wrapper.get('[data-testid="sous-chef-result"]').text())
            .toContain("Herb rice");
    } finally {
        wrapper.unmount();
    }
});

it("retries a failed alternative with the same request after the form changes", async () => {
    const pinia = createPinia();
    setActivePinia(pinia);

    useProfileStore().createProfile({
        name: "Test household",
        servingCount: 2,
        dietaryLifestyle: "Vegan",
        allergies: ["Peanuts"],
        noAllergies: false,
        excludedIngredients: ["Onion"],
        noExcludedIngredients: false,
        isDefault: false,
    });

    usePantryStore().addProduct({
        name: "Rice",
        storage: "Pantry",
        quantity: "1",
        measurementUnit: "unit",
        expirationDate: null,
    });

    const firstRecipe = {
        title: "Lemon rice",
        servings: 2,
        preparationTime: 5,
        cookingTime: 15,
        ingredients: [{ name: "Rice", quantity: 150, unit: "g" }],
        instructions: ["Cook the rice with lemon."],
    };

    vi.mocked(generateGeminiRecipe)
        .mockResolvedValueOnce({ status: "generated", recipe: firstRecipe })
        .mockRejectedValueOnce(new Error("Gemini unavailable"))
        .mockResolvedValueOnce({
            status: "generated",
            recipe: { ...firstRecipe, title: "Herb rice" },
        });

    const wrapper = mount(SousChef, { global: { plugins: [pinia] } });

    try {
        const ingredient = wrapper.get<HTMLInputElement>(
            '[data-testid^="sous-chef-ingredient-"]',
        );
        const preferences = wrapper.get('[data-testid="sous-chef-preferences"]');
        const generateButton = wrapper.get<HTMLButtonElement>(
            '[data-testid="sous-chef-generate"]',
        );
        const result = () => wrapper.get('[data-testid="sous-chef-result"]').text();

        await ingredient.setValue(true);
        await preferences.setValue("Keep it mild.");
        await generateButton.trigger("click");
        await flushPromises();

        await wrapper.get('[data-testid="sous-chef-generate-another"]')
            .trigger("click");
        await flushPromises();

        expect(generateButton.text()).toBe("Try again");
        expect(result()).toContain("Lemon rice");

        await ingredient.setValue(false);
        await preferences.setValue("Make it spicy.");

        expect(generateButton.element.disabled).toBe(false);

        await generateButton.trigger("click");
        await flushPromises();

        const alternativeRequest = {
            ingredients: ["Rice"],
            servings: 2,
            dietaryLifestyle: "Vegan",
            allergies: ["Peanuts"],
            excludedIngredients: ["Onion"],
            preferences: "Keep it mild.",
            previousRecipeTitle: "[AI] Lemon rice",
        };

        expect(generateGeminiRecipe).toHaveBeenCalledTimes(3);
        expect(generateGeminiRecipe).toHaveBeenNthCalledWith(
            2, alternativeRequest, "fake-test-key",
        );
        expect(generateGeminiRecipe).toHaveBeenNthCalledWith(
            3, alternativeRequest, "fake-test-key",
        );
        expect(result()).toContain("Herb rice");
    } finally {
        wrapper.unmount();
    }
});

it.each(["without collection", "existing collection", "new collection", "cancel selector", "cancel creation"])(
    "saves a generated recipe through the collection selector: %s", async (action) => {
        const pinia = createPinia();
        setActivePinia(pinia);

        useProfileStore().createProfile({
            name: "Test household",
            servingCount: 2,
            dietaryLifestyle: "None",
            allergies: [],
            noAllergies: true,
            excludedIngredients: [],
            noExcludedIngredients: true,
            isDefault: false,
        });

        usePantryStore().addProduct({
            name: "Rice",
            storage: "Pantry",
            quantity: "1",
            measurementUnit: "unit",
            expirationDate: null,
        });

        vi.mocked(generateGeminiRecipe).mockResolvedValueOnce({
            status: "generated",
            recipe: {
                title: "Lemon rice",
                servings: 2,
                preparationTime: 5,
                cookingTime: 15,
                ingredients: [{ name: "Rice", quantity: 150, unit: "g" }],
                instructions: ["Cook the rice with lemon."],
            },
        });

        const recipeBook = useRecipeBookStore();
        const wrapper = mount(SousChef, { global: { plugins: [pinia] } });

        try {
            expect(wrapper.find('[data-testid="sous-chef-save-recipe"]').exists())
                .toBe(false);

            await wrapper.get<HTMLInputElement>(
                '[data-testid^="sous-chef-ingredient-"]',
            ).setValue(true);
            await wrapper.get('[data-testid="sous-chef-generate"]').trigger("click");
            await flushPromises();

            const saveButton = wrapper.get<HTMLButtonElement>(
                '[data-testid="sous-chef-save-recipe"]',
            );

            await saveButton.trigger("click");

            const selector = wrapper.getComponent(RecipeCollectionSelector);
            expect(selector.props("open")).toBe(true);
            expect(selector.props("recipeTitle")).toBe("[AI] Lemon rice");
            expect(recipeBook.recipes).toHaveLength(0);
            expect(saveButton.text()).toBe("Save recipe");

            const cancelled = action.startsWith("cancel");
            let collectionId: string | undefined;
            let duplicateError = "";
            let countAfterDuplicate = 0;

            if (action === "cancel selector") {
                selector.vm.$emit("update:open", false);
            } else if (action === "existing collection") {
                collectionId = recipeBook.createCollection("Weeknight dinners").id;
                selector.vm.$emit("select", collectionId);
            } else if (action === "new collection" || action === "cancel creation") {
                selector.vm.$emit("create");
                await flushPromises();
                const createDialog = wrapper.getComponent(CreateCollectionDialog);

                if (action === "cancel creation") {
                    createDialog.vm.$emit("update:open", false);
                } else {
                    recipeBook.createCollection("Weeknight dinners");
                    createDialog.vm.$emit("create", "Weeknight dinners");
                    await flushPromises();
                    duplicateError = createDialog.props("errorMessage") ?? "";
                    countAfterDuplicate = recipeBook.recipes.length;
                    createDialog.vm.$emit("create", "AI recipes");
                    collectionId = recipeBook.collections.find(item => item.name === "AI recipes")?.id;
                }
            } else {
                selector.vm.$emit("saveWithoutCollection");
            }
            await flushPromises();

            expect(saveButton.text()).toBe(cancelled ? "Save recipe" : "Recipe saved");
            expect(saveButton.element.disabled).toBe(!cancelled);
            expect(recipeBook.recipes).toHaveLength(cancelled ? 0 : 1);
            expect(recipeBook.recipes.map(item => ({
                title: item.title,
                readyInMinutes: item.readyInMinutes,
                ingredients: item.ingredients,
                steps: item.steps,
            }))).toEqual(cancelled ? [] : [{
                title: "[AI] Lemon rice",
                readyInMinutes: 20,
                ingredients: [{ name: "Rice", amount: 150, unit: "g" }],
                steps: [{ number: 1, instruction: "Cook the rice with lemon.", ingredients: [] }],
            }]);
            expect(duplicateError).toBe(action === "new collection"
                ? "A collection with this name already exists." : "");
            expect(countAfterDuplicate).toBe(0);
            const assigned = recipeBook.collections.flatMap(item => item.recipeIds);
            expect(assigned).toEqual(collectionId ? [recipeBook.recipes[0]!.id] : []);
            expect(selector.props("open")).toBe(false);
            expect(wrapper.getComponent(CreateCollectionDialog).props("open")).toBe(false);
            await saveButton.trigger("click");
            expect(recipeBook.recipes).toHaveLength(cancelled ? 0 : 1);
        } finally {
            wrapper.unmount();
        }
    });

it("filters pantry ingredients without removing hidden selections", async () => {
    const pinia = createPinia();
    setActivePinia(pinia);

    useProfileStore().createProfile({
        name: "Test household",
        servingCount: 2,
        dietaryLifestyle: "None",
        allergies: [],
        noAllergies: true,
        excludedIngredients: [],
        noExcludedIngredients: true,
        isDefault: false,
    });

    const pantryStore = usePantryStore();
    for (const name of ["Rice", "Eggs"]) {
        pantryStore.addProduct({
            name,
            storage: "Pantry",
            quantity: "1",
            measurementUnit: "unit",
            expirationDate: null,
        });
    }

    vi.mocked(generateGeminiRecipe).mockResolvedValueOnce({ status: "no_recipe" });

    const wrapper = mount(SousChef, { global: { plugins: [pinia] } });

    try {
        const rice = pantryStore.products.find((product) => product.name === "Rice")!;
        const eggs = pantryStore.products.find((product) => product.name === "Eggs")!;
        const riceSelector = `[data-testid="sous-chef-ingredient-${rice.id}"]`;
        const eggsSelector = `[data-testid="sous-chef-ingredient-${eggs.id}"]`;
        const search = wrapper.get<HTMLInputElement>('[data-testid="sous-chef-pantry-search"]');
        const generateButton = wrapper.get<HTMLButtonElement>('[data-testid="sous-chef-generate"]');

        await wrapper.get<HTMLInputElement>(riceSelector).setValue(true);
        await search.setValue("  EGG  ");

        expect(wrapper.find(riceSelector).exists()).toBe(false);
        expect(wrapper.find(eggsSelector).exists()).toBe(true);
        expect(generateButton.element.disabled).toBe(false);

        await generateButton.trigger("click");
        await flushPromises();

        expect(generateGeminiRecipe).toHaveBeenCalledExactlyOnceWith({
            ingredients: ["Rice"],
            servings: 2,
            dietaryLifestyle: "None",
            allergies: [],
            excludedIngredients: [],
        }, "fake-test-key");

        await search.setValue("banana");
        expect(wrapper.text()).toContain("No pantry ingredients match your search.");

        await search.setValue("");
        expect(wrapper.get<HTMLInputElement>(riceSelector).element.checked).toBe(true);
        expect(wrapper.find(eggsSelector).exists()).toBe(true);
    } finally {
        wrapper.unmount();
    }
});

it("uses the new active profile's constraints and default servings after a profile switch", async () => {
    const pinia = createPinia();
    setActivePinia(pinia);

    const profileStore = useProfileStore();
    const firstProfile = profileStore.createProfile({
        name: "First household",
        servingCount: 4,
        dietaryLifestyle: "None",
        allergies: ["Peanuts"],
        noAllergies: false,
        excludedIngredients: ["Onion"],
        noExcludedIngredients: false,
        isDefault: false,
    });
    const secondProfile = profileStore.createProfile({
        name: "Second household",
        servingCount: 2,
        dietaryLifestyle: "Vegan",
        allergies: ["Sesame"],
        noAllergies: false,
        excludedIngredients: ["Mushrooms"],
        noExcludedIngredients: false,
        isDefault: false,
    });
    profileStore.setActiveProfile(firstProfile.id);

    usePantryStore().addProduct({
        name: "Rice",
        storage: "Pantry",
        quantity: "1",
        measurementUnit: "unit",
        expirationDate: null,
    });

    vi.mocked(generateGeminiRecipe).mockResolvedValueOnce({ status: "no_recipe" });

    const wrapper = mount(SousChef, { global: { plugins: [pinia] } });

    try {
        const servings = wrapper.get<HTMLInputElement>(
            '[data-testid="sous-chef-servings"]',
        );

        expect(servings.element.value).toBe("4");
        await servings.setValue("6");

        profileStore.setActiveProfile(secondProfile.id);
        await flushPromises();

        expect(servings.element.value).toBe("2");

        await wrapper.get<HTMLInputElement>(
            '[data-testid^="sous-chef-ingredient-"]',
        ).setValue(true);
        await wrapper.get('[data-testid="sous-chef-generate"]').trigger("click");
        await flushPromises();

        expect(generateGeminiRecipe).toHaveBeenCalledExactlyOnceWith({
            ingredients: ["Rice"],
            servings: 2,
            dietaryLifestyle: "Vegan",
            allergies: ["Sesame"],
            excludedIngredients: ["Mushrooms"],
        }, "fake-test-key");
    } finally {
        wrapper.unmount();
    }
});

async function mountPaginatedSousChef() {
    const pinia = createPinia();
    setActivePinia(pinia);

    useProfileStore().createProfile({
        name: "Test household",
        servingCount: 2,
        dietaryLifestyle: "None",
        allergies: [],
        noAllergies: true,
        excludedIngredients: [],
        noExcludedIngredients: true,
        isDefault: false,
    });

    const pantry = usePantryStore();

    for (let index = 1; index <= 13; index++) {
        pantry.addProduct({
            name: `Ingredient ${index}`,
            storage: "Pantry",
            quantity: "1",
            measurementUnit: "unit",
            expirationDate: null,
        });
    }

    const wrapper = mount(SousChef, {
        global: { plugins: [pinia] },
    });

    return { wrapper, pantry };
}

it("paginates ingredients and generates with selections from both pages", async () => {
    const { wrapper, pantry } = await mountPaginatedSousChef();

    vi.mocked(generateGeminiRecipe).mockResolvedValueOnce({
        status: "no_recipe",
    });

    try {
        const ingredients = () =>
            wrapper.findAll('[data-testid^="sous-chef-ingredient-"]');

        const previous = wrapper.get<HTMLButtonElement>(
            '[data-testid="sous-chef-previous-page"]',
        );
        const next = wrapper.get<HTMLButtonElement>(
            '[data-testid="sous-chef-next-page"]',
        );

        expect(ingredients()).toHaveLength(12);
        expect(previous.element.disabled).toBe(true);
        expect(next.element.disabled).toBe(false);

        const firstId = pantry.products[0]!.id;
        await wrapper.get(
            `[data-testid="sous-chef-ingredient-${firstId}"]`,
        ).setValue(true);

        await next.trigger("click");

        expect(ingredients()).toHaveLength(1);
        expect(next.element.disabled).toBe(true);
        expect(wrapper.get('[data-testid="sous-chef-page-indicator"]').text())
            .toBe("Page 2 of 2");

        await ingredients()[0]!.setValue(true);
        await previous.trigger("click");

        expect(wrapper.get<HTMLInputElement>(
            `[data-testid="sous-chef-ingredient-${firstId}"]`,
        ).element.checked).toBe(true);

        await wrapper.get('[data-testid="sous-chef-generate"]')
            .trigger("click");
        await flushPromises();

        expect(generateGeminiRecipe).toHaveBeenCalledExactlyOnceWith(
            expect.objectContaining({
                ingredients: ["Ingredient 1", "Ingredient 13"],
            }),
            "fake-test-key",
        );
    } finally {
        wrapper.unmount();
    }
});

it("resets pagination when searching and shows the empty state", async () => {
    const { wrapper } = await mountPaginatedSousChef();

    try {
        await wrapper.get('[data-testid="sous-chef-next-page"]')
            .trigger("click");

        const search = wrapper.get('[data-testid="sous-chef-pantry-search"]');
        await search.setValue("Ingredient");

        expect(wrapper.get('[data-testid="sous-chef-page-indicator"]').text())
            .toBe("Page 1 of 2");

        await search.setValue("Ingredient 13");

        expect(wrapper.findAll('[data-testid^="sous-chef-ingredient-"]'))
            .toHaveLength(1);
        expect(wrapper.find('[data-testid="sous-chef-next-page"]').exists())
            .toBe(false);

        await search.setValue("banana");

        expect(wrapper.findAll('[data-testid^="sous-chef-ingredient-"]'))
            .toHaveLength(0);
        expect(wrapper.text())
            .toContain("No pantry ingredients match your search.");
        expect(wrapper.find('[data-testid="sous-chef-page-indicator"]').exists())
            .toBe(false);
    } finally {
        wrapper.unmount();
    }
});

it("returns to a valid page when the last page disappears", async () => {
    const { wrapper, pantry } = await mountPaginatedSousChef();

    try {
        await wrapper.get('[data-testid="sous-chef-next-page"]')
            .trigger("click");

        pantry.deleteProduct(pantry.products[12]!.id);
        await flushPromises();

        expect(wrapper.findAll('[data-testid^="sous-chef-ingredient-"]'))
            .toHaveLength(12);
        expect(wrapper.find('[data-testid="sous-chef-next-page"]').exists())
            .toBe(false);
    } finally {
        wrapper.unmount();
    }
});
