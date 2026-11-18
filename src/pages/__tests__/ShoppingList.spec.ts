import { beforeEach, describe, expect, it } from "vitest";
import { mount } from "@vue/test-utils";
import { createPinia, setActivePinia } from "pinia";

import ShoppingList from "../ShoppingList.vue";
import { useShoppingListStore } from "@/stores/shoppingList";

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
});