import { beforeEach, describe, expect, it } from "vitest";
import { mount } from "@vue/test-utils";
import { createPinia, setActivePinia } from "pinia";

import ShoppingList from "../ShoppingList.vue";
import { useShoppingListStore } from "@/stores/shoppingList";
import ShoppingItemFormDialog from "@/components/shopping-list/ShoppingItemFormDialog.vue";

describe("ShoppingList page", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  it("shows an explanatory message and an option to add an item when empty", () => {
    const wrapper = mount(ShoppingList);

    expect(wrapper.find('[data-testid="shopping-list-empty"]').text()).toContain(
      "Your shopping list is empty",
    );
    expect(wrapper.find('[data-testid="shopping-list-add-first"]').exists()).toBe(true);
    expect(wrapper.findAll('[data-testid="shopping-list-item"]')).toHaveLength(0);
  });

  it("shows the name, quantity, unit and purchase status of each item", () => {
    useShoppingListStore().$patch({
      items: [
        { id: "1", name: "Milk", quantity: 2, unit: "liters", checked: false },
        { id: "2", name: "Eggs", quantity: null, unit: "", checked: true },
      ],
    });

    const wrapper = mount(ShoppingList);
    const items = wrapper.findAll('[data-testid="shopping-list-item"]');

    expect(items).toHaveLength(2);
    expect(items[0].text()).toContain("Milk");
    expect(items[0].get('[data-testid="shopping-list-item-quantity"]').text()).toBe("2 liters");
    expect(items[0].get('[data-testid="shopping-list-item-status"]').text()).toBe("To buy");

    expect(items[1].find('[data-testid="shopping-list-item-quantity"]').exists()).toBe(false);
    expect(items[1].get('[data-testid="shopping-list-item-status"]').text()).toBe("Purchased");
  });

  it("shows a single add button when the list is empty", () => {
    const wrapper = mount(ShoppingList);

    expect(wrapper.find('[data-testid="shopping-list-add"]').exists()).toBe(false);
    expect(wrapper.find('[data-testid="shopping-list-add-first"]').exists()).toBe(true);
  });

  it("shows only the header add button when the list has items", () => {
    useShoppingListStore().$patch({
      items: [{ id: "1", name: "Milk", quantity: null, unit: "", checked: false }],
    });

    const wrapper = mount(ShoppingList);

    expect(wrapper.find('[data-testid="shopping-list-add"]').exists()).toBe(true);
    expect(wrapper.find('[data-testid="shopping-list-add-first"]').exists()).toBe(false);
  });

  it("opens the edit form with the selected item", async () => {
    const store = useShoppingListStore();
    store.$patch({
      items: [
        { id: "1", name: "Milk", quantity: 2, unit: "liters", checked: false },
        { id: "2", name: "Eggs", quantity: 6, unit: "units", checked: true },
      ],
    });

    const wrapper = mount(ShoppingList, {
      global: {
        stubs: {
          ShoppingItemFormDialog: true,
        },
      },
    });

    try {
      await wrapper
        .findAll('[data-testid="shopping-list-item-edit"]')[1]
        .trigger("click");

      const dialog = wrapper.getComponent(ShoppingItemFormDialog);

      expect(dialog.props("open")).toBe(true);
      expect(dialog.props("item")).toEqual(store.items[1]);
    } finally {
      wrapper.unmount();
    }
  });

  it("opens an empty add form after closing the edit form", async () => {
    const store = useShoppingListStore();
    store.addItem({ name: "Milk", quantity: 2, unit: "liters" });

    const wrapper = mount(ShoppingList, {
      global: {
        stubs: {
          ShoppingItemFormDialog: true,
        },
      },
    });

    try {
      await wrapper
        .get('[data-testid="shopping-list-item-edit"]')
        .trigger("click");

      const dialog = wrapper.getComponent(ShoppingItemFormDialog);

      dialog.vm.$emit("update:open", false);
      await wrapper.vm.$nextTick();

      expect(dialog.props("open")).toBe(false);

      await wrapper.get('[data-testid="shopping-list-add"]').trigger("click");

      expect(dialog.props("open")).toBe(true);
      expect(dialog.props("item")).toBeNull();
    } finally {
      wrapper.unmount();
    }
  });

  describe("purchase control (US57)", () => {
    function seedItems() {
      useShoppingListStore().$patch({
        items: [
          { id: "1", name: "Milk", quantity: null, unit: "", checked: false },
          { id: "2", name: "Eggs", quantity: null, unit: "", checked: true },
        ],
      });
    }

    it("provides a purchase checkbox for each item", () => {
      seedItems();
      const wrapper = mount(ShoppingList);

      expect(wrapper.findAll('[data-testid="shopping-list-item-checkbox"]')).toHaveLength(2);
    });

    it("reflects the purchase status in the checkbox", () => {
      seedItems();
      const wrapper = mount(ShoppingList);
      const boxes = wrapper.findAll<HTMLInputElement>('[data-testid="shopping-list-item-checkbox"]');

      expect(boxes[0].element.checked).toBe(false);
      expect(boxes[1].element.checked).toBe(true);
    });

    it("marks an item as purchased without removing it from the list", async () => {
      seedItems();
      const wrapper = mount(ShoppingList);

      await wrapper.findAll('[data-testid="shopping-list-item-checkbox"]')[0].setValue(true);

      const items = wrapper.findAll('[data-testid="shopping-list-item"]');
      expect(items).toHaveLength(2);
      expect(items[0].get('[data-testid="shopping-list-item-status"]').text()).toBe("Purchased");
    });

    it("unmarks a purchased item", async () => {
      seedItems();
      const wrapper = mount(ShoppingList);

      await wrapper.findAll('[data-testid="shopping-list-item-checkbox"]')[1].setValue(false);

      const items = wrapper.findAll('[data-testid="shopping-list-item"]');
      expect(items[1].get('[data-testid="shopping-list-item-status"]').text()).toBe("To buy");
    });

    it("visually distinguishes purchased items from items to buy", () => {
      seedItems();
      const wrapper = mount(ShoppingList);
      const names = wrapper.findAll('[data-testid="shopping-list-item-name"]');

      expect(names[0].classes()).not.toContain("line-through");
      expect(names[1].classes()).toContain("line-through");
    });
  });
});