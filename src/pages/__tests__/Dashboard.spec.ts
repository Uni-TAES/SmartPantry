import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { flushPromises, mount, type VueWrapper } from "@vue/test-utils";
import { createPinia, setActivePinia } from "pinia";
import { nextTick } from "vue";
import { createMemoryHistory, createRouter } from "vue-router";

import Dashboard from "../Dashboard.vue";
import ProductFormDialog from "@/components/pantry/ProductFormDialog.vue";
import { usePantryStore } from "@/stores/pantry";

describe("Dashboard pantry inventory (TS-87)", () => {
    let wrapper: VueWrapper | undefined;

    beforeEach(() => {
        setActivePinia(createPinia());
    });

    afterEach(() => {
        wrapper?.unmount();
        wrapper = undefined;
    });

    async function mountDashboard() {
        const router = createRouter({
            history: createMemoryHistory(),
            routes: [
                { path: "/dashboard", component: Dashboard },
                { path: "/pantry", component: { template: "<div>Pantry</div>" } },
                { path: "/sous-chef", name: "sous-chef", component: { template: "<div>Sous-Chef</div>" }, },
                { path: "/recipes", component: { template: "<div>Recipes</div>" } },
                { path: "/recipes/:id", component: { template: "<div>Recipe</div>" } },
            ],
        });

        await router.push("/dashboard");
        await router.isReady();

        wrapper = mount(Dashboard, {
            global: {
                plugins: [router],
                stubs: {
                    ProductDetailsDialog: true,
                    ProductFormDialog: true,
                },
            },
        });

        return { wrapper, router };
    }

    function addMilk() {
        usePantryStore().addProduct({
            name: "Milk",
            storage: "Fridge",
            quantity: "2",
            measurementUnit: "liters",
            expirationDate: new Date("2030-12-31T00:00:00"),
        });
    }

    it("shows the empty state and opens product creation", async () => {
        const { wrapper } = await mountDashboard();

        expect(wrapper.find('[data-testid="dashboard-empty-pantry"]').exists())
            .toBe(true);
        expect(wrapper.get('[data-testid="dashboard-product-count"]').text())
            .toBe("0 products");

        await wrapper
            .get('[data-testid="dashboard-add-first-product"]')
            .trigger("click");

        expect(wrapper.findComponent(ProductFormDialog).props("open"))
            .toBe(true);
    });

    it("displays every product and its inventory information", async () => {
        const store = usePantryStore();
        addMilk();

        for (let index = 0; index < 5; index++) {
            store.addProduct({
                name: `Product ${index}`,
                storage: "Pantry",
                quantity: "1",
                measurementUnit: "unit",
                expirationDate: null,
            });
        }

        const { wrapper } = await mountDashboard();
        const products = wrapper.get('[data-testid="dashboard-products"]');

        expect(products.findAll('[data-testid^="dashboard-product-"]'))
            .toHaveLength(6);
        expect(products.text()).toContain("Milk");
        expect(products.text()).toContain("Fridge");
        expect(products.text()).toContain("2 liters");
        expect(products.text()).toContain("31 Dec 2030");
        expect(products.text()).toContain("No expiration date");
        expect(wrapper.get('[data-testid="dashboard-product-count"]').text())
            .toBe("6 products");
    });

    it("reacts to additions, data updates and deletion", async () => {
        const store = usePantryStore();
        const { wrapper } = await mountDashboard();

        addMilk();
        await nextTick();

        expect(wrapper.get('[data-testid="dashboard-products"]').text())
            .toContain("Milk");

        // Check reactive rendering independently of the pending edit action.
        store.products[0]!.name = "Updated Milk";
        store.products[0]!.quantity = "3";
        await nextTick();

        expect(wrapper.get('[data-testid="dashboard-products"]').text())
            .toContain("Updated Milk");
        expect(wrapper.get('[data-testid="dashboard-products"]').text())
            .toContain("3 liters");

        store.deleteProduct(store.products[0]!.id);
        await nextTick();

        expect(wrapper.find('[data-testid="dashboard-products"]').exists())
            .toBe(false);
        expect(wrapper.find('[data-testid="dashboard-empty-pantry"]').exists())
            .toBe(true);
    });

    it("shows the assigned category and retains legacy storage labels", async () => {
        const store = usePantryStore();
        const category = store.addCategory("Cellar");
        addMilk();
        store.products[0]!.categoryId = category.id;
        const { wrapper } = await mountDashboard();
        expect(wrapper.get('[data-testid="product-category"]').text()).toBe("Cellar");
        store.products[0]!.categoryId = undefined;
        await nextTick();
        expect(wrapper.get('[data-testid="product-category"]').text()).toBe("Fridge");
    });

    it("opens creation from the header and handles success", async () => {
        const { wrapper } = await mountDashboard();

        await wrapper
            .get('[data-testid="dashboard-add-product"]')
            .trigger("click");

        const dialog = wrapper.findComponent(ProductFormDialog);
        expect(dialog.props("open")).toBe(true);

        dialog.vm.$emit("success");
        dialog.vm.$emit("update:open", false);
        await nextTick();

        expect(wrapper.find('[data-testid="dashboard-product-success"]').exists())
            .toBe(true);
        expect(dialog.props("open")).toBe(false);
    });

    it("links to the Pantry page", async () => {
        const { wrapper, router } = await mountDashboard();

        await wrapper
            .get('[data-testid="dashboard-manage-pantry"]')
            .trigger("click");

        await flushPromises();

        expect(router.currentRoute.value.path).toBe("/pantry");
    });

    it("suggests recipes with their pantry match and a link to each one", async () => {
        usePantryStore().addProduct({
            name: "Onion",
            storage: "Pantry",
            quantity: "1",
            measurementUnit: "unit",
            expirationDate: null,
        });

        const { wrapper } = await mountDashboard();
        const suggestions = wrapper.findAll('[data-testid="dashboard-suggestion"]');

        expect(suggestions).toHaveLength(3);
        expect(suggestions[0]!.text()).toContain("Easy Slow Cooker Chicken Tortilla Soup");
        expect(suggestions[0]!.text()).toContain("11% pantry match");
        expect(suggestions[0]!.get('a[href="/recipes/715392"]').text()).toBe("View recipe");
    });
});
