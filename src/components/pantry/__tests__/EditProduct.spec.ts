import { flushPromises, mount, type VueWrapper } from "@vue/test-utils";
import { createPinia, setActivePinia } from "pinia";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { usePantryStore } from "@/stores/pantry";
import ProductDetailsDialog from "../ProductDetailsDialog.vue";

describe("Edit product (ProductDetailsDialog)", () => {
  let wrapper: VueWrapper | undefined;

  beforeEach(() => {
    setActivePinia(createPinia());
  });

  afterEach(() => {
    wrapper?.unmount();
    wrapper = undefined;
    document.body.innerHTML = "";
  });

  // The dialog is rendered in a portal, so we query document.body
  function byTestId<T extends HTMLElement>(id: string): T | null {
    return document.body.querySelector<T>(`[data-testid="${id}"]`);
  }

  function mountDialog() {
    const store = usePantryStore();

    store.addProduct({
      name: "Milk",
      storage: "Fridge",
      quantity: "2",
      measurementUnit: "liters",
      expirationDate: null,
    });

    const product = store.products[0]!;

    wrapper = mount(ProductDetailsDialog, {
      props: { product, open: true },
      attachTo: document.body,
    });

    return { store, product };
  }

  async function openEditForm() {
    const ctx = mountDialog();

    await flushPromises();

    byTestId<HTMLButtonElement>("edit-product-button")!.click();

    await flushPromises();

    return ctx;
  }

  async function setName(value: string) {
    const input = byTestId<HTMLInputElement>("product-name-input")!;

    input.value = value;
    input.dispatchEvent(new Event("input", { bubbles: true }));

    await flushPromises();
  }

  async function setQuantity(value: string) {
    const input = byTestId<HTMLInputElement>("product-quantity-input")!;

    input.value = value;
    input.dispatchEvent(new Event("input", { bubbles: true }));

    await flushPromises();
  }

  async function submit() {
    byTestId<HTMLFormElement>("edit-product-form")!.dispatchEvent(
      new Event("submit", { bubbles: true, cancelable: true }),
    );

    await flushPromises();
  }

  it("shows the product details with an edit button", async () => {
    mountDialog();

    await flushPromises();

    expect(byTestId("product-details-name")?.textContent).toContain("Milk");
    expect(byTestId("edit-product-button")).not.toBeNull();
  });

  it("opens the edit form pre-filled with the product data", async () => {
    await openEditForm();

    expect(byTestId<HTMLInputElement>("product-name-input")!.value).toBe("Milk");
    expect(byTestId<HTMLSelectElement>("product-category-select")!.value).toBe("storage-fridge");
    expect(byTestId<HTMLInputElement>("product-quantity-input")!.value).toBe("2");
    expect(byTestId<HTMLInputElement>("product-unit-input")!.value).toBe("liters");
  });

  it("saves the changes through the store and keeps the id", async () => {
    const { store, product } = await openEditForm();

    await setName("Oat Milk");
    await submit();

    expect(store.products).toHaveLength(1);
    expect(store.products[0]!.name).toBe("Oat Milk");
    expect(store.products[0]!.id).toBe(product.id);
    expect(byTestId("product-form-error")).toBeNull();
  });

  it("shows a validation error and does not save an empty name", async () => {
    const { store } = await openEditForm();

    await setName("");
    await submit();

    expect(byTestId("product-form-error")?.textContent).toContain("Name is required");
    expect(store.products[0]!.name).toBe("Milk");
    expect(byTestId("edit-product-form")).not.toBeNull();
  });

  it("discards the changes when editing is cancelled", async () => {
    const { store } = await openEditForm();

    await setName("Something else");

    byTestId<HTMLButtonElement>("cancel-edit-button")!.click();
    await flushPromises();

    expect(store.products[0]!.name).toBe("Milk");
    expect(byTestId("edit-product-form")).toBeNull();
  });

  it.each(["0.5", "1.5", "2"])(
    "saves a valid quantity: %s",
    async (quantity) => {
      const { store } = await openEditForm();

      await setQuantity(quantity);
      await submit();

      expect(store.products[0]!.quantity).toBe(quantity);
      expect(byTestId("product-form-error")).toBeNull();
      expect(byTestId("edit-product-form")).toBeNull();
    },
  );

  it.each(["", "   ", "abc", "0", "-2", "1e2", "Infinity"])(
    "rejects an invalid quantity without changing the product: %j",
    async (quantity) => {
      const { store } = await openEditForm();
      const originalProduct = { ...store.products[0]! };

      await setQuantity(quantity);
      await submit();

      expect(store.products[0]).toEqual(originalProduct);
      expect(byTestId("product-form-error")?.textContent).toContain(
        quantity.trim()
          ? "Quantity must be a positive number"
          : "Quantity is required",
      );
      expect(byTestId("edit-product-form")).not.toBeNull();
      expect(
        byTestId<HTMLInputElement>("product-quantity-input")!.value,
      ).toBe(quantity);
    },
  );
});
