import { expect, it, vi } from "vitest";
import { flushPromises, mount } from "@vue/test-utils";
import { createPinia, setActivePinia } from "pinia";

import SousChef from "../SousChef.vue";
import { usePantryStore } from "@/stores/pantry";
import { useProfileStore } from "@/stores/profile";
import { generateRecipe } from "@/services/recipe-generation.service";

vi.mock("@/services/recipe-generation.service", () => ({
    generateRecipe: vi.fn(),
}));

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