import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mount } from "@vue/test-utils";
import { createPinia, setActivePinia } from "pinia";
import ProductCard from "../ProductCard.vue";

describe("Product expiration indicators", () => {
    beforeEach(() => {
        setActivePinia(createPinia());
        vi.useFakeTimers();
        vi.setSystemTime(new Date(2027, 6, 15, 12));
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it.each([
        {
            date: new Date(2027, 6, 14),
            expected: "product-expired",
            unexpected: "product-expiring-soon",
        },
        {
            date: new Date(2027, 6, 15),
            expected: "product-expiring-soon",
            unexpected: "product-expired",
        },
    ])("shows the correct indicator for $date", ({ date, expected, unexpected }) => {
        const wrapper = mount(ProductCard, {
            props: {
                product: {
                    id: "milk",
                    name: "Milk",
                    storage: "Fridge",
                    quantity: "2",
                    measurementUnit: "liters",
                    expirationDate: date,
                },
            },
            global: {
                stubs: { ProductDetailsDialog: true },
            },
        });

        expect(wrapper.find(`[data-testid="${expected}"]`).exists()).toBe(true);
        expect(wrapper.find(`[data-testid="${unexpected}"]`).exists()).toBe(false);

        wrapper.unmount();
    });

    it.each([null, new Date(2027, 6, 20)])(
        "shows no warning for expiration %s",
        (expirationDate) => {
            const wrapper = mount(ProductCard, {
                props: {
                    product: {
                        id: "milk",
                        name: "Milk",
                        storage: "Fridge",
                        quantity: "2",
                        measurementUnit: "liters",
                        expirationDate,
                    },
                },
                global: {
                    stubs: { ProductDetailsDialog: true },
                },
            });

            expect(wrapper.find('[data-testid="product-expired"]').exists())
                .toBe(false);
            expect(wrapper.find('[data-testid="product-expiring-soon"]').exists())
                .toBe(false);

            if (expirationDate === null) {
                expect(wrapper.get('[data-testid="product-expiration-date"]').text())
                    .toBe("No expiration date");
            }

            wrapper.unmount();
        },
    );
});
