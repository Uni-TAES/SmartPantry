import { beforeEach, describe, expect, it, vi } from "vitest";
import { mount } from "@vue/test-utils";
import { createPinia, setActivePinia } from "pinia";
import { defineComponent, nextTick } from "vue";

import type { RecipeProvider } from "@/adapters/recipes/recipe-provider";
import { usePantryStore } from "@/stores/pantry";
import { useProfileStore } from "@/stores/profile";

import { SUGGESTED_RECIPES } from "@/lib/suggested-recipes";
import { useRecipeSuggestions } from "../useRecipeSuggestions";

const { searchMock } = vi.hoisted(() => ({
    searchMock: vi.fn<RecipeProvider["search"]>(),
}));

vi.mock("@/adapters/recipes/spoonacular/spoonacular.adapter", () => ({
    createSpoonacularAdapter: () => ({
        search: searchMock,
        getById: vi.fn<RecipeProvider["getById"]>(),
    }),
}));

function profile(id: string, dietaryLifestyle: string, overrides: Record<string, unknown> = {}) {
    return {
        id,
        name: id,
        servingCount: 2,
        dietaryLifestyle,
        allergies: [],
        noAllergies: true,
        excludedIngredients: [],
        noExcludedIngredients: true,
        isDefault: id === "p1",
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-01T00:00:00.000Z",
        ...overrides,
    };
}

function setProfiles(...profiles: ReturnType<typeof profile>[]) {
    useProfileStore().$patch({ profiles, activeProfileId: profiles[0]!.id });
}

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

function mountSuggestions() {
    let suggestions!: ReturnType<typeof useRecipeSuggestions>;

    mount(defineComponent({
        setup() {
            suggestions = useRecipeSuggestions();
            return () => null;
        },
    }));

    return suggestions;
}

function ids(suggestions: ReturnType<typeof useRecipeSuggestions>) {
    return suggestions.cards.value.map((card) => card.recipe.id);
}

describe("useRecipeSuggestions", () => {
    beforeEach(() => {
        vi.stubEnv("VITE_SPOONACULAR_API_KEY", "test-key");
        setActivePinia(createPinia());
        searchMock.mockReset();
    });

    it.each(["None", "Vegetarian", "Vegan"] as const)(
        "shows the three fixed recipes for a %s profile",
        (diet) => {
            setProfiles(profile("p1", diet));

            const suggestions = mountSuggestions();

            expect(ids(suggestions)).toEqual(SUGGESTED_RECIPES[diet].map((recipe) => recipe.id));
            expect(suggestions.cards.value).toHaveLength(3);
        },
    );

    it("never calls the recipe service", () => {
        setProfiles(profile("p1", "Vegan"));

        mountSuggestions();

        expect(searchMock).not.toHaveBeenCalled();
    });

    it("falls back to the recipes without a diet when there is no active profile", () => {
        const suggestions = mountSuggestions();

        expect(ids(suggestions)).toEqual(SUGGESTED_RECIPES.None.map((recipe) => recipe.id));
    });

    it("shows how much of each recipe is already in the pantry", () => {
        setProfiles(profile("p1", "Vegan"));
        const [first] = SUGGESTED_RECIPES.Vegan;
        const half = first!.ingredients.slice(0, first!.ingredients.length / 2);
        addPantryProducts(...half.map((ingredient) => ingredient.name));

        const suggestions = mountSuggestions();

        expect(suggestions.cards.value[0]!.pantryMatch).toBe(
            Math.round((half.length / first!.ingredients.length) * 100),
        );
    });

    it("hides recipes that use an excluded ingredient", () => {
        setProfiles(profile("p1", "Vegan", { excludedIngredients: ["Eggplant"], noExcludedIngredients: false }));

        const suggestions = mountSuggestions();

        expect(ids(suggestions)).not.toContain("782601");
        expect(suggestions.cards.value).toHaveLength(2);
    });

    it("shows no fixed recipes when the profile has allergies", () => {
        setProfiles(profile("p1", "Vegetarian", { allergies: ["Peanut"], noAllergies: false }));

        const suggestions = mountSuggestions();

        expect(suggestions.hasAllergies.value).toBe(true);
        expect(suggestions.cards.value).toEqual([]);
    });

    it("updates when another profile becomes active", async () => {
        setProfiles(profile("p1", "None"), profile("p2", "Vegan"));
        const suggestions = mountSuggestions();

        useProfileStore().setActiveProfile("p2");
        await nextTick();

        expect(ids(suggestions)).toEqual(SUGGESTED_RECIPES.Vegan.map((recipe) => recipe.id));
    });
});
