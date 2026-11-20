import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createPinia, setActivePinia } from "pinia";
import { usePantryStore } from "../pantry";

describe("Pantry expiring products", () => {
    beforeEach(() => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date(2027, 6, 15, 12));
        setActivePinia(createPinia());
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it("includes only products expiring within 48 hours", () => {
        const store = usePantryStore();

        const products = [
            { name: "Expired", date: new Date(2027, 6, 14) },
            { name: "Today", date: new Date(2027, 6, 15) },
            { name: "Tomorrow", date: new Date(2027, 6, 16) },
            { name: "Later", date: new Date(2027, 6, 20) },
            { name: "No date", date: null },
        ];

        for (const product of products) {
            store.addProduct({
                name: product.name,
                storage: "Fridge",
                quantity: "1",
                measurementUnit: "unit",
                expirationDate: product.date,
            });
        }

        expect(store.expiringSoon.map((product) => product.name))
            .toEqual(["Today", "Tomorrow"]);
    });

    it("updates the expiring list when a product's date changes", () => {
        const store = usePantryStore();

        store.addProduct({
            name: "Milk",
            storage: "Fridge",
            quantity: "2",
            measurementUnit: "liters",
            expirationDate: new Date(2027, 6, 20),
        });

        expect(store.expiringSoon).toHaveLength(0);

        const product = store.products[0]!;

        store.updateProduct(product.id, {
            name: product.name,
            storage: product.storage,
            quantity: product.quantity,
            measurementUnit: product.measurementUnit,
            expirationDate: new Date(2027, 6, 16),
        });

        expect(store.expiringSoon.map((item) => item.id)).toEqual([product.id]);
    });
});