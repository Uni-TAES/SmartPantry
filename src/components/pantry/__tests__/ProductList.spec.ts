import { beforeEach, describe, expect, it } from "vitest";
import { mount } from "@vue/test-utils";
import { createPinia, setActivePinia } from "pinia";

import ProductList from "../ProductList.vue";
import { usePantryStore } from "@/stores/pantry";

describe("ProductList (US08)", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  it("shows the empty state when there are no products", () => {
    const wrapper = mount(ProductList);

    expect(wrapper.text()).toContain("No pantry items yet.");
  });

  it("shows name, storage, quantity, unit and expiration date", () => {
    const store = usePantryStore();

    store.addProduct({
      name: "Milk",
      storage: "Fridge",
      quantity: "2",
      measurementUnit: "liters",
      expirationDate: new Date("2027-12-31T00:00:00"),
    });

    const wrapper = mount(ProductList);
    const text = wrapper.text();

    expect(text).toContain("Milk");
    expect(text).toContain("Fridge");
    expect(text).toContain("2 liters");
    expect(text).toContain("Expires:");
    expect(text).not.toContain("No pantry items yet.");
  });

  it("updates when a product is added", async () => {
    const store = usePantryStore();
    const wrapper = mount(ProductList);

    store.addProduct({
      name: "Eggs",
      storage: "Fridge",
      quantity: "12",
      measurementUnit: "units",
      expirationDate: null,
    });
    await wrapper.vm.$nextTick();

    expect(wrapper.text()).toContain("Eggs");
    expect(wrapper.text()).toContain("No expiration date");
  });
});