import { expect, it, vi } from "vitest";
import { flushPromises, mount } from "@vue/test-utils";
import { createPinia, setActivePinia } from "pinia";

import SousChef from "../SousChef.vue";
import { usePantryStore } from "@/stores/pantry";
import { useProfileStore } from "@/stores/profile";
import { generateRecipe, RecipeGenerationError } from "@/services/recipe-generation.service";

vi.mock("@/services/recipe-generation.service", async (importOriginal) => {
    const actual = await importOriginal<
        typeof import("@/services/recipe-generation.service")
    >();

    return {
        ...actual,
        generateRecipe: vi.fn(),
    };
});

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

    vi.mocked(generateRecipe).mockResolvedValueOnce({
        title: "Lemon rice",
        servings: 2,
        preparationTime: 5,
        cookingTime: 15,
        ingredients: [{ name: "Rice", quantity: 150, unit: "g" }],
        instructions: ["Cook the rice."],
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

        expect(generateRecipe).toHaveBeenCalledExactlyOnceWith({
            ingredients: ["Rice"],
            servings: 2,
            dietaryLifestyle: "Vegan",
            allergies: ["Peanuts"],
            excludedIngredients: ["Onion"],
        });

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
        error: new RecipeGenerationError(504),
        message: "Recipe generation timed out.",
    },
    {
        label: "a provider failure",
        error: new RecipeGenerationError(502),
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

    vi.mocked(generateRecipe).mockClear();
    vi.mocked(generateRecipe).mockRejectedValueOnce(error);

    vi.mocked(generateRecipe).mockResolvedValueOnce({
        title: "Lemon rice",
        servings: 2,
        preparationTime: 5,
        cookingTime: 15,
        ingredients: [{ name: "Rice", quantity: 150, unit: "g" }],
        instructions: ["Cook the rice."],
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

        expect(generateRecipe).toHaveBeenCalledTimes(2);
        expect(vi.mocked(generateRecipe).mock.calls[1]).toEqual(
            vi.mocked(generateRecipe).mock.calls[0],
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