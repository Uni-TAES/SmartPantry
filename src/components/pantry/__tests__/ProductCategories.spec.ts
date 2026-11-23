import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { flushPromises, mount, type VueWrapper } from "@vue/test-utils";
import { createPinia, setActivePinia } from "pinia";
import { usePantryStore } from "../../../stores/pantry";
import ProductFormDialog from "../ProductFormDialog.vue";
import ProductDetailsDialog from "../ProductDetailsDialog.vue";

// Keep real form controls and event handling; only stub the dialog's portal/layout.
const stubs = Object.fromEntries([
  "Dialog", "DialogContent", "DialogHeader", "DialogTitle", "DialogDescription", "DialogFooter",
].map((name) => [name, { template: "<div><slot /></div>" }]));

describe("US24 product category forms", () => {
  let wrapper: VueWrapper | undefined;
  beforeEach(() => setActivePinia(createPinia()));
  afterEach(() => wrapper?.unmount());

  async function creationForm() {
    wrapper = mount(ProductFormDialog, { props: { open: true }, global: { stubs } });
    await wrapper.get("#product-name").setValue("Milk");
    await wrapper.get("#product-quantity").setValue("2");
    await wrapper.get("#product-unit").setValue("liters");
    return wrapper;
  }

  async function editForm(storage = "Fridge", categoryId?: string) {
    const store = usePantryStore();
    store.addProduct({ name: "Milk", storage, categoryId, quantity: "2", measurementUnit: "liters", expirationDate: null });
    wrapper = mount(ProductDetailsDialog, {
      props: { product: store.products[0]!, open: true },
      global: { stubs: { ...stubs, ConfirmRemoveProductDialog: true } },
    });
    await wrapper.get('[data-testid="edit-product-button"]').trigger("click");
    return wrapper;
  }

  it("lists predefined categories and saves a selected one during creation", async () => {
    const form = await creationForm();
    expect(form.findAll("#product-category option").map((option) => option.text()))
      .toEqual(["Select storage category", "Fridge", "Freezer", "Pantry"]);
    await form.get("#product-category").setValue("storage-freezer");
    await form.get("form").trigger("submit");
    expect(usePantryStore().products[0]).toMatchObject({ name: "Milk", categoryId: "storage-freezer", storage: "Freezer" });
    expect(form.emitted("success")).toHaveLength(1);
  });

  it("rejects empty/duplicate names, then creates and saves a category without losing form data", async () => {
    const form = await creationForm();
    await form.get('[data-testid="add-category-button"]').trigger("click");
    expect(form.get('[data-testid="category-error"]').text()).toBe("Category name is required");
    await form.get("#new-category-name").setValue("  fRiDgE  ");
    await form.get('[data-testid="add-category-button"]').trigger("click");
    expect(form.get('[data-testid="category-error"]').text()).toBe("Category already exists");
    expect(usePantryStore().categories).toHaveLength(3);

    await form.get("#new-category-name").setValue("  Cellar  ");
    await form.get("#new-category-name").trigger("keydown", { key: "Enter" });
    await flushPromises();
    const category = usePantryStore().categories.find((category) => category.name === "Cellar")!;
    expect((form.get("#product-category").element as HTMLSelectElement).value).toBe(category.id);
    expect((form.get("#product-name").element as HTMLInputElement).value).toBe("Milk");
    expect((form.get("#product-quantity").element as HTMLInputElement).value).toBe("2");
    await form.get("form").trigger("submit");
    expect(usePantryStore().products[0]).toMatchObject({ categoryId: category.id, storage: "Cellar", name: "Milk", quantity: "2" });
  });

  it("loads an existing custom category and saves a newly created category during editing", async () => {
    const store = usePantryStore();
    const existing = store.addCategory("Cellar");
    const form = await editForm("Cellar", existing.id);
    expect((form.get("#product-category").element as HTMLSelectElement).value).toBe(existing.id);
    await form.get("#new-category-name").setValue("Garage");
    await form.get('[data-testid="add-category-button"]').trigger("click");
    const category = store.categories.find((category) => category.name === "Garage")!;
    await form.get("form").trigger("submit");
    expect(store.products[0]).toMatchObject({ categoryId: category.id, storage: "Garage", name: "Milk", quantity: "2" });
  });

  it("keeps legacy storage on cancel and permits assigning a predefined category afterwards", async () => {
    const form = await editForm("Old cupboard");
    const store = usePantryStore();
    expect(form.get("#product-category option").text()).toBe("Old cupboard");
    await form.get("#product-category").setValue("storage-pantry");
    await form.get('[data-testid="cancel-edit-button"]').trigger("click");
    expect(store.products[0]).toMatchObject({ storage: "Old cupboard", categoryId: undefined });
    await form.get('[data-testid="edit-product-button"]').trigger("click");
    await form.get("#product-category").setValue("storage-pantry");
    await form.get("form").trigger("submit");
    expect(store.products[0]).toMatchObject({ storage: "Pantry", categoryId: "storage-pantry" });
  });
});
