import { expect, it, vi } from "vitest";
import { flushPromises, mount } from "@vue/test-utils";
import { createPinia, setActivePinia } from "pinia";

import SousChef from "../SousChef.vue";
import { usePantryStore } from "@/stores/pantry";
import { useProfileStore } from "@/stores/profile";
import { generateGeminiRecipe } from "@/services/gemini-recipe";

vi.mock("@/services/gemini-recipe", () => ({
    generateGeminiRecipe: vi.fn<typeof generateGeminiRecipe>(),
}));

it("generates and displays a recipe from the selected ingredients and active profile", async () => {
    const pinia = createPinia();
    setActivePinia(pinia);

    const profileStore = useProfileStore();
    profileStore.createProfile({
        name: "Test household",
        servingCount: 2,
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

    vi.mocked(generateGeminiRecipe).mockResolvedValueOnce({
        title: "Lemon rice",
        servings: 2,
        preparationTime: 5,
        cookingTime: 15,
        ingredients: [{ name: "Rice", quantity: 150, unit: "g" }],
        instructions: ["Cook the rice."],
    });

    vi.stubEnv("VITE_GEMINI_API_KEY", "fake-test-key");

    const wrapper = mount(SousChef, { global: { plugins: [pinia] } });

    try {
        const button = wrapper.get<HTMLButtonElement>('[data-testid="sous-chef-generate"]');
        expect(button.element.disabled).toBe(true);

        const rice = pantryStore.products.find((product) => product.name === "Rice")!;
        await wrapper.get(`[data-testid="sous-chef-ingredient-${rice.id}"]`).setValue(true);
        await button.trigger("click");
        await flushPromises();

        expect(generateGeminiRecipe).toHaveBeenCalledExactlyOnceWith({
            ingredients: ["Rice"],
            servings: 2,
            dietaryLifestyle: "Vegan",
            allergies: ["Peanuts"],
            excludedIngredients: ["Onion"],
        }, "fake-test-key");

        const result = wrapper.get('[data-testid="sous-chef-result"]');
        expect(result.text()).toContain("Lemon rice");
        expect(result.text()).toContain("2 servings");
        expect(result.text()).toContain("Cook the rice.");
    } finally {
        wrapper.unmount();
        vi.unstubAllEnvs();
    }
});
