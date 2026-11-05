import { describe, it, expect, beforeEach, vi } from "vitest";
import { mount } from "@vue/test-utils";
import { createPinia, setActivePinia } from "pinia";

import AddProductModal from "../AddProductModal.vue";
import { usePantryStore } from "@/stores/pantry";

describe("AddProductModal", () => {
  let pantryStore: ReturnType<typeof usePantryStore>;
  let wrapper: ReturnType<typeof mount>;

  beforeEach(() => {
    const pinia = createPinia();
    setActivePinia(pinia);

    pantryStore = usePantryStore();

    wrapper = mount(AddProductModal, {
      global: {
        plugins: [pinia],
      },
    });
  });

  it("does not display the modal initially", () => {
    expect(wrapper.find(".modal").exists()).toBe(false);
  });

  it("opens the modal when clicking the trigger", async () => {
    await wrapper.find(".btn-primary").trigger("click");

    expect(wrapper.find(".modal").exists()).toBe(true);
  });

  it("renders custom trigger content", () => {
    const customWrapper = mount(AddProductModal, {
      slots: {
        trigger: "Add something to my fridge",
      },
      global: {
        plugins: [createPinia()],
      },
    });

    expect(customWrapper.text()).toContain("Add something to my fridge");
  });

  it("closes the modal when clicking the close button", async () => {
    await wrapper.find(".btn-primary").trigger("click");
    await wrapper.find(".close-btn").trigger("click");

    expect(wrapper.find(".modal").exists()).toBe(false);
  });

  it("closes the modal when clicking the cancel button", async () => {
    await wrapper.find(".btn-primary").trigger("click");
    await wrapper.find(".btn-secondary").trigger("click");

    expect(wrapper.find(".modal").exists()).toBe(false);
  });

  it("closes the modal when clicking the overlay", async () => {
    await wrapper.find(".btn-primary").trigger("click");
    await wrapper.find(".modal-overlay").trigger("click");

    expect(wrapper.find(".modal").exists()).toBe(false);
  });

  it("displays validation errors when submitting an empty form", async () => {
    await wrapper.find(".btn-primary").trigger("click");
    await wrapper.find("form").trigger("submit");

    expect(wrapper.text()).toContain("Name is required");
    expect(wrapper.text()).toContain("Storage location is required");
    expect(wrapper.text()).toContain("Quantity is required");
    expect(wrapper.text()).toContain("Measurement unit is required");

    expect(pantryStore.products).toHaveLength(0);
  });

  it("clears a field error when the user edits that field", async () => {
    await wrapper.find(".btn-primary").trigger("click");
    await wrapper.find("form").trigger("submit");

    expect(wrapper.text()).toContain("Name is required");

    await wrapper.find("#product-name").setValue("Milk");

    expect(wrapper.text()).not.toContain("Name is required");
  });

  it("adds a product when submitting valid data", async () => {
    await wrapper.find(".btn-primary").trigger("click");

    await wrapper.find("#product-name").setValue("Milk");
    await wrapper.find("#product-storage").setValue("Fridge");
    await wrapper.find("#product-quantity").setValue("2");
    await wrapper.find("#product-unit").setValue("Liters");
    await wrapper.find("#product-expiration").setValue("2026-12-31");

    await wrapper.find("form").trigger("submit");

    expect(pantryStore.products).toHaveLength(1);

    expect(pantryStore.products[0]).toMatchObject({
      name: "Milk",
      storage: "Fridge",
      quantity: "2",
      measurementUnit: "Liters",
    });

    expect(pantryStore.products[0].expirationDate).toBeInstanceOf(Date);

    expect(wrapper.find(".modal").exists()).toBe(false);
  });

  it("does not add a product when the form is invalid", async () => {
    const addProductSpy = vi.spyOn(pantryStore, "addProduct");

    await wrapper.find(".btn-primary").trigger("click");

    await wrapper.find("#product-name").setValue("Milk");

    await wrapper.find("form").trigger("submit");

    expect(addProductSpy).not.toHaveBeenCalled();
    expect(wrapper.find(".modal").exists()).toBe(true);
  });

  it("resets the form when closing the modal", async () => {
    await wrapper.find(".btn-primary").trigger("click");

    await wrapper.find("#product-name").setValue("Milk");

    await wrapper.find(".close-btn").trigger("click");

    await wrapper.find(".btn-primary").trigger("click");

    expect(
      (wrapper.find("#product-name").element as HTMLInputElement).value,
    ).toBe("");
  });

  it("displays Zod validation errors when submitting an empty form", async () => {
    await wrapper.find(".btn-primary").trigger("click");

    await wrapper.find("form").trigger("submit");

    expect(wrapper.text()).toContain("Name is required");
    expect(wrapper.text()).toContain("Storage location is required");
    expect(wrapper.text()).toContain("Quantity is required");
    expect(wrapper.text()).toContain("Measurement unit is required");
  });

  it("clears the name validation error when the user starts typing", async () => {
    await wrapper.find(".btn-primary").trigger("click");

    await wrapper.find("form").trigger("submit");

    expect(wrapper.text()).toContain("Name is required");

    await wrapper.find("#product-name").setValue("Milk");

    expect(wrapper.text()).not.toContain("Name is required");
  });

  it("does not add a product when validation fails", async () => {
    const addProductSpy = vi.spyOn(pantryStore, "addProduct");

    await wrapper.find(".btn-primary").trigger("click");

    await wrapper.find("form").trigger("submit");

    expect(addProductSpy).not.toHaveBeenCalled();
  });
});
