import { beforeEach, describe, expect, it } from "vitest";
import { createPinia, setActivePinia } from "pinia";

import { useProductForm } from "../useProductForm";
import { usePantryStore } from "../../stores/pantry";

describe("Product form quantity validation", () => {
    beforeEach(() => {
        setActivePinia(createPinia());
    });

    function filledForm(quantity: string) {
        const productForm = useProductForm();

        Object.assign(productForm.form, {
            name: "Milk",
            storage: "Fridge",
            quantity,
            measurementUnit: "liters",
            expirationDate: "",
        });

        return productForm;
    }

    it.each(["2", "0.5", "1.5"])(
        "saves a valid quantity: %s",
        (quantity) => {
            const productForm = filledForm(quantity);

            expect(productForm.submit()).toBe(true);
            expect(usePantryStore().products[0]!.quantity).toBe(quantity);
        },
    );

    it.each(["abc", "0", "-2", "Infinity"])(
        "shows an error and preserves the form for quantity: %s",
        (quantity) => {
            const productForm = filledForm(quantity);

            expect(productForm.submit()).toBe(false);
            expect(productForm.errors.quantity).toBe(
                "Quantity must be a positive number",
            );
            expect(usePantryStore().products).toHaveLength(0);
            expect(productForm.form.quantity).toBe(quantity);
        },
    );

    it("requires a quantity", () => {
        const productForm = filledForm("");

        expect(productForm.submit()).toBe(false);
        expect(productForm.errors.quantity).toBe("Quantity is required");
        expect(usePantryStore().products).toHaveLength(0);
    });
});