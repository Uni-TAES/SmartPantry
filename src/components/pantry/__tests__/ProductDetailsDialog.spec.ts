import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mount, type VueWrapper } from "@vue/test-utils";
import { createPinia, setActivePinia } from "pinia";

import ProductDetailsDialog from "../ProductDetailsDialog.vue";
import { usePantryStore } from "@/stores/pantry";
import { fromDateInput, toDateInput } from "@/lib/expiration";

describe("Product details expiration", () => {
    let wrapper: VueWrapper | undefined;

    beforeEach(() => {
        setActivePinia(createPinia());
        vi.useFakeTimers();
        vi.setSystemTime(new Date(2027, 6, 15, 12));
    });

    afterEach(() => {
        wrapper?.unmount();
        wrapper = undefined;
        vi.useRealTimers();
    });

    function mountDetails(date: string) {
        const store = usePantryStore();

        store.addProduct({
            name: "Milk",
            storage: "Fridge",
            quantity: "2",
            measurementUnit: "liters",
            expirationDate: fromDateInput(date),
        });

        const product = store.products[0]!;

        wrapper = mount(ProductDetailsDialog, {
            props: { product, open: true },
            global: {
                stubs: {
                    Dialog: { template: "<div><slot /></div>" },
                    DialogContent: { template: "<div><slot /></div>" },
                    DialogTitle: { template: "<h2><slot /></h2>" },
                    DialogDescription: { template: "<p><slot /></p>" },
                },
            },
        });

        return { wrapper, store, id: product.id };
    }

    async function startEditing(target: VueWrapper) {
        const editButton = target
            .findAll("button")
            .find((button) => button.text() === "Edit product");

        expect(editButton).toBeDefined();
        await editButton!.trigger("click");
    }

    it.each([
        ["2027-07-14", "product-details-expired"],
        ["2027-07-16", "product-details-expiring-soon"],
    ])("shows the expiration indicator for %s", (date, testId) => {
        const { wrapper } = mountDetails(date);

        expect(wrapper.find(`[data-testid="${testId}"]`).exists()).toBe(true);
    });

    it("opens editing with the original summer date", async () => {
        const { wrapper } = mountDetails("2027-07-15");

        await startEditing(wrapper);

        expect(
            (wrapper.get("#product-expiration").element as HTMLInputElement).value,
        ).toBe("2027-07-15");
    });

    it("preserves the date when saving without changes", async () => {
        const { wrapper, store, id } = mountDetails("2027-07-15");

        await startEditing(wrapper);
        await wrapper.get("form").trigger("submit");

        expect(store.products).toHaveLength(1);
        expect(store.products[0]!.id).toBe(id);
        expect(toDateInput(store.products[0]!.expirationDate))
            .toBe("2027-07-15");
    });

    it("saves a changed expiration date", async () => {
        const { wrapper, store } = mountDetails("2027-07-15");

        await startEditing(wrapper);
        await wrapper.get("#product-expiration").setValue("2027-07-20");
        await wrapper.get("form").trigger("submit");

        expect(toDateInput(store.products[0]!.expirationDate))
            .toBe("2027-07-20");
    });

    it("does not save the date when cancelling", async () => {
        const { wrapper, store } = mountDetails("2027-07-15");

        await startEditing(wrapper);
        await wrapper.get("#product-expiration").setValue("2027-07-20");

        const cancelButton = wrapper
            .findAll("button")
            .find((button) => button.text() === "Cancel");

        expect(cancelButton).toBeDefined();
        await cancelButton!.trigger("click");

        expect(toDateInput(store.products[0]!.expirationDate))
            .toBe("2027-07-15");
    });
});