import { beforeEach, describe, expect, it } from "vitest";
import { createApp, nextTick } from "vue";
import { createPinia, setActivePinia } from "pinia";
import piniaPluginPersistedstate from "pinia-plugin-persistedstate";

import { usePantryStore } from "../pantry";
import { fromDateInput, toDateInput } from "@/lib/expiration";

function activatePersistedPinia() {
    const pinia = createPinia();
    pinia.use(piniaPluginPersistedstate);
    createApp({}).use(pinia);
    setActivePinia(pinia);
}

describe("Pantry expiration persistence", () => {
    beforeEach(() => {
        localStorage.clear();
        activatePersistedPinia();
    });

    it("preserves the selected calendar date after reloading", async () => {
        const store = usePantryStore();

        store.addProduct({
            name: "Milk",
            storage: "Fridge",
            quantity: "2",
            measurementUnit: "liters",
            expirationDate: fromDateInput("2027-07-15"),
        });

        const id = store.products[0]!.id;
        await nextTick();

        activatePersistedPinia();
        const reloaded = usePantryStore();
        const product = reloaded.products[0]!;

        expect(product.id).toBe(id);
        expect(product.expirationDate).toBeInstanceOf(Date);
        expect(toDateInput(product.expirationDate)).toBe("2027-07-15");
    });

    it("preserves an edited expiration date after reloading", async () => {
        const store = usePantryStore();

        store.addProduct({
            name: "Milk",
            storage: "Fridge",
            quantity: "2",
            measurementUnit: "liters",
            expirationDate: fromDateInput("2027-07-15"),
        });

        const product = store.products[0]!;

        store.updateProduct(product.id, {
            name: product.name,
            storage: product.storage,
            quantity: product.quantity,
            measurementUnit: product.measurementUnit,
            expirationDate: fromDateInput("2027-07-20"),
        });

        await nextTick();

        activatePersistedPinia();
        const reloaded = usePantryStore();

        expect(reloaded.products).toHaveLength(1);
        expect(reloaded.products[0]!.id).toBe(product.id);
        expect(toDateInput(reloaded.products[0]!.expirationDate))
            .toBe("2027-07-20");
    });

    it("preserves the removal of an expiration date after reloading", async () => {
        const store = usePantryStore();

        store.addProduct({
            name: "Rice",
            storage: "Pantry",
            quantity: "1",
            measurementUnit: "kg",
            expirationDate: fromDateInput("2027-07-15"),
        });

        const product = store.products[0]!;

        store.updateProduct(product.id, {
            name: product.name,
            storage: product.storage,
            quantity: product.quantity,
            measurementUnit: product.measurementUnit,
            expirationDate: null,
        });

        await nextTick();

        activatePersistedPinia();
        const reloaded = usePantryStore();

        expect(reloaded.products).toHaveLength(1);
        expect(reloaded.products[0]!.expirationDate).toBeNull();
    });
});