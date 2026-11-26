import { beforeEach, describe, expect, it } from "vitest";
import { mount } from "@vue/test-utils";
import { createPinia, setActivePinia } from "pinia";

import ShoppingItemFormDialog from "../ShoppingItemFormDialog.vue";
import { useShoppingListStore } from "@/stores/shoppingList";

function mountEditForm() {
    const store = useShoppingListStore();

    store.$patch({
        items: [
            {
                id: "milk",
                name: "Milk",
                quantity: 2,
                unit: "liters",
                checked: true,
            },
        ],
    });

    const wrapper = mount(ShoppingItemFormDialog, {
        props: {
            open: true,
            item: store.items[0],
        },
        global: {
            stubs: {
                Dialog: { template: "<div><slot /></div>" },
                DialogContent: { template: "<div><slot /></div>" },
                DialogHeader: { template: "<div><slot /></div>" },
                DialogTitle: { template: "<h2><slot /></h2>" },
                DialogDescription: { template: "<p><slot /></p>" },
                DialogFooter: { template: "<div><slot /></div>" },
            },
        },
    });

    return { wrapper, store };
}

describe("ShoppingItemFormDialog editing (US52)", () => {
    beforeEach(() => {
        setActivePinia(createPinia());
    });

    it("shows current details and saves changes to the same item", async () => {
        const { wrapper, store } = mountEditForm();

        try {
            expect(
                wrapper.get<HTMLInputElement>('[data-testid="shopping-item-name"]')
                    .element.value,
            ).toBe("Milk");

            expect(
                wrapper.get<HTMLInputElement>('[data-testid="shopping-item-quantity"]')
                    .element.value,
            ).toBe("2");

            expect(
                wrapper.get<HTMLInputElement>('[data-testid="shopping-item-unit"]')
                    .element.value,
            ).toBe("liters");

            expect(wrapper.get('[data-testid="shopping-item-save"]').text())
                .toBe("Save changes");

            await wrapper.get('[data-testid="shopping-item-name"]').setValue("Oat milk");
            await wrapper.get('[data-testid="shopping-item-quantity"]').setValue("3");
            await wrapper.get('[data-testid="shopping-item-unit"]').setValue("bottles");
            await wrapper.get("form").trigger("submit");

            expect(store.items).toEqual([
                {
                    id: "milk",
                    name: "Oat milk",
                    quantity: 3,
                    unit: "bottles",
                    checked: true,
                },
            ]);

            expect(wrapper.emitted("success")).toHaveLength(1);
            expect(wrapper.emitted("update:open")).toEqual([[false]]);
        } finally {
            wrapper.unmount();
        }
    });

    it("discards unsaved changes when cancelled and reopened", async () => {
        const { wrapper, store } = mountEditForm();
        const before = { ...store.items[0] };

        try {
            await wrapper.get('[data-testid="shopping-item-name"]').setValue("Changed");
            await wrapper.get('[data-testid="shopping-item-quantity"]').setValue("9");
            await wrapper.get('[data-testid="shopping-item-unit"]').setValue("boxes");

            await wrapper.get('[data-testid="shopping-item-cancel"]').trigger("click");

            expect(store.items).toEqual([before]);
            expect(wrapper.emitted("success")).toBeUndefined();
            expect(wrapper.emitted("update:open")).toEqual([[false]]);

            await wrapper.setProps({ open: false });
            await wrapper.setProps({ open: true });

            expect(
                wrapper.get<HTMLInputElement>('[data-testid="shopping-item-name"]')
                    .element.value,
            ).toBe("Milk");

            expect(
                wrapper.get<HTMLInputElement>('[data-testid="shopping-item-quantity"]')
                    .element.value,
            ).toBe("2");

            expect(
                wrapper.get<HTMLInputElement>('[data-testid="shopping-item-unit"]')
                    .element.value,
            ).toBe("liters");
        } finally {
            wrapper.unmount();
        }
    });

    it("shows a validation error and keeps the form open without changing the item", async () => {
        const { wrapper, store } = mountEditForm();
        const before = { ...store.items[0] };

        try {
            await wrapper.get('[data-testid="shopping-item-quantity"]').setValue("0");
            await wrapper.get("form").trigger("submit");

            expect(wrapper.get('[data-testid="shopping-item-error"]').text())
                .toBe("Quantity must be greater than zero");

            expect(store.items).toEqual([before]);
            expect(wrapper.emitted("success")).toBeUndefined();
            expect(wrapper.emitted("update:open")).toBeUndefined();
        } finally {
            wrapper.unmount();
        }
    });
});