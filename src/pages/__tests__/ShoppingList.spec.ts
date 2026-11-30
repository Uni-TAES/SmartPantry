import { beforeEach, describe, expect, it, afterEach } from "vitest";
import { flushPromises, mount } from "@vue/test-utils";
import { createPinia, setActivePinia } from "pinia";
import { nextTick } from "vue";
import { usePantryStore } from "@/stores/pantry";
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

  describe("transfer to pantry (US59)", () => {
    let wrapper: ReturnType<typeof mount> | undefined;

    const query = <T extends Element>(selector: string) => document.body.querySelector<T>(selector);

    function seed(milkChecked = true) {
      useShoppingListStore().$patch({
        items: [
          { id: "1", name: "Milk", quantity: 2, unit: "liters", checked: milkChecked },
          { id: "2", name: "Bread", quantity: null, unit: "", checked: false },
        ],
      });
    }

    function mountPage() {
      wrapper = mount(ShoppingList, { attachTo: document.body });
      return wrapper;
    }

    async function openDialog() {
      query<HTMLButtonElement>('[data-testid="shopping-list-transfer"]')!.click();
      await flushPromises();
    }

    afterEach(() => {
      wrapper?.unmount();
      wrapper = undefined;
      document.body.innerHTML = "";
    });

    it("hides the transfer action while no item is checked", () => {
      seed(false);

      expect(mountPage().find('[data-testid="shopping-list-transfer"]').exists()).toBe(false);
    });

    it("shows the transfer action when at least one item is checked", () => {
      seed();

      expect(mountPage().find('[data-testid="shopping-list-transfer"]').exists()).toBe(true);
    });

    it("opens the review dialog with the checked items only", async () => {
      seed();
      mountPage();

      await openDialog();

      expect(document.body.querySelectorAll('[data-testid="transfer-row"]')).toHaveLength(1);
      expect(query('[data-testid="transfer-item-name"]')?.textContent).toContain("Milk");
    });

    it("moves the checked items to the pantry on confirm and keeps the others", async () => {
      seed();
      const view = mountPage();

      await openDialog();

      const category = query<HTMLSelectElement>('[data-testid="transfer-item-category"]')!;
      category.value = "storage-fridge";
      category.dispatchEvent(new Event("change", { bubbles: true }));
      await nextTick();

      query<HTMLButtonElement>('[data-testid="transfer-confirm"]')!.click();
      await flushPromises();

      const names = view
        .findAll('[data-testid="shopping-list-item-name"]')
        .map((name) => name.text());

      expect(names).toEqual(["Bread"]);
      expect(usePantryStore().products.map((product) => product.name)).toEqual(["Milk"]);
      expect(query('[data-testid="transfer-dialog"]')).toBeNull();
    });

    it("leaves the list and the pantry unchanged when cancelled", async () => {
      seed();
      const view = mountPage();

      await openDialog();
      query<HTMLButtonElement>('[data-testid="transfer-cancel"]')!.click();
      await flushPromises();

      expect(view.findAll('[data-testid="shopping-list-item"]')).toHaveLength(2);
      expect(usePantryStore().products).toHaveLength(0);
    });
  });

});