import { mount } from "@vue/test-utils";
import { createPinia, setActivePinia } from "pinia";
import { describe, it, expect, beforeEach } from "vitest";
import AddProductModal from "../AddProductModal.vue";
import { usePantryStore } from "../../../stores/pantry";

const milk = {
  id: "1",
  name: "Milk",
  storage: "Fridge",
  quantity: "2",
  measurementUnit: "liters",
  expirationDate: new Date("2030-11-20T00:00:00"),
};

describe("AddProductModal - edit mode", () => {
  beforeEach(() => setActivePinia(createPinia()));

  function mountEdit() {
    const store = usePantryStore();
    store.products.push({ ...milk });
    const wrapper = mount(AddProductModal, {
      props: { product: milk },
    });
    return { wrapper, store };
  }

  const value = (w: ReturnType<typeof mountEdit>["wrapper"], sel: string) =>
    (w.get(sel).element as HTMLInputElement).value;

  it("opens pre-filled with the current data", () => {
    const { wrapper } = mountEdit();
    expect(value(wrapper, "#product-name")).toBe("Milk");
    expect(value(wrapper, "#product-storage")).toBe("Fridge");
    expect(value(wrapper, "#product-quantity")).toBe("2");
    expect(value(wrapper, "#product-unit")).toBe("liters");
    expect(value(wrapper, "#product-expiration")).toBe("2030-11-20");
  });

  it("saves changes without creating a duplicate", async () => {
    const { wrapper, store } = mountEdit();
    await wrapper.get("#product-quantity").setValue("5");
    await wrapper.get("form").trigger("submit");

    expect(store.products).toHaveLength(1);
    expect(store.products[0]!.quantity).toBe("5");
  });

  it("applies the same validations as registration", async () => {
    const { wrapper, store } = mountEdit();
    await wrapper.get("#product-name").setValue("");
    await wrapper.get("form").trigger("submit");

    expect(wrapper.text()).toContain("Name is required");
    expect(store.products[0]!.name).toBe("Milk");
  });

  it("keeps the previous data when cancelling", async () => {
    const { wrapper, store } = mountEdit();
    await wrapper.get("#product-name").setValue("Changed");
    await wrapper.get(".btn-secondary").trigger("click");

    expect(store.products[0]!.name).toBe("Milk");
    expect(wrapper.emitted("close")).toBeTruthy();
  });
});