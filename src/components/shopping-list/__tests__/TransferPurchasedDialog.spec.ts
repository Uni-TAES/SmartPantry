import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { flushPromises, mount } from "@vue/test-utils";
import { createPinia, setActivePinia } from "pinia";
import { nextTick } from "vue";

import TransferPurchasedDialog from "../TransferPurchasedDialog.vue";
import { useShoppingListStore } from "@/stores/shoppingList";
import { usePantryStore } from "@/stores/pantry";

type Field = HTMLInputElement | HTMLSelectElement;

const query = <T extends Element>(selector: string) => document.body.querySelector<T>(selector);
const queryAll = (selector: string) => document.body.querySelectorAll(selector);

async function setField(selector: string, value: string) {
  const element = query<Field>(selector)!;

  element.value = value;
  element.dispatchEvent(
    new Event(element instanceof HTMLSelectElement ? "change" : "input", { bubbles: true }),
  );
  await nextTick();
}

async function click(selector: string) {
  query<HTMLButtonElement>(selector)!.click();
  await nextTick();
}

describe("TransferPurchasedDialog (US59)", () => {
  let wrapper: ReturnType<typeof mount> | undefined;

  async function mountDialog() {
    wrapper = mount(TransferPurchasedDialog, { props: { open: true }, attachTo: document.body });
    await flushPromises();
    return wrapper;
  }

  beforeEach(() => {
    setActivePinia(createPinia());
    useShoppingListStore().$patch({
      items: [
        { id: "1", name: "Milk", quantity: 2, unit: "liters", checked: true },
        { id: "2", name: "Bread", quantity: null, unit: "", checked: false },
      ],
    });
  });

  afterEach(() => {
    wrapper?.unmount();
    wrapper = undefined;
    document.body.innerHTML = "";
  });

  it("lists the checked items with their quantity and unit prefilled", async () => {
    await mountDialog();

    expect(queryAll('[data-testid="transfer-row"]')).toHaveLength(1);
    expect(query('[data-testid="transfer-item-name"]')?.textContent).toContain("Milk");
    expect(query<HTMLInputElement>('[data-testid="transfer-item-quantity"]')?.value).toBe("2");
    expect(query<HTMLInputElement>('[data-testid="transfer-item-unit"]')?.value).toBe("liters");
  });

  it("offers the predefined and the custom pantry categories", async () => {
    const custom = usePantryStore().addCategory("Cellar");
    await mountDialog();

    const values = Array.from(
      query<HTMLSelectElement>('[data-testid="transfer-item-category"]')!.options,
    ).map((option) => option.value);

    expect(values).toEqual(
      expect.arrayContaining(["storage-fridge", "storage-freezer", "storage-pantry", custom.id]),
    );
  });

  it("shows the affected item and stays open when a value is missing", async () => {
    const view = await mountDialog();

    await click('[data-testid="transfer-confirm"]');

    expect(query('[data-testid="transfer-item-error"]')?.textContent).toContain("Select a category");
    expect(query('[data-testid="transfer-error"]')).not.toBeNull();
    expect(view.emitted("update:open")).toBeUndefined();
    expect(usePantryStore().products).toHaveLength(0);
    expect(useShoppingListStore().items).toHaveLength(2);
  });

  it("transfers the items and closes when confirmed", async () => {
    const view = await mountDialog();

    await setField('[data-testid="transfer-item-category"]', "storage-fridge");
    await setField('[data-testid="transfer-item-expiration"]', "2027-01-10");
    await click('[data-testid="transfer-confirm"]');

    expect(view.emitted("success")?.[0]).toEqual([1]);
    expect(view.emitted("update:open")?.[0]).toEqual([false]);
    expect(usePantryStore().products.map((product) => product.name)).toEqual(["Milk"]);
    expect(useShoppingListStore().items.map((item) => item.name)).toEqual(["Bread"]);
  });

  it("leaves the list and the pantry unchanged when cancelled", async () => {
    const view = await mountDialog();

    await setField('[data-testid="transfer-item-category"]', "storage-fridge");
    await click('[data-testid="transfer-cancel"]');

    expect(view.emitted("update:open")?.[0]).toEqual([false]);
    expect(view.emitted("success")).toBeUndefined();
    expect(usePantryStore().products).toHaveLength(0);
    expect(useShoppingListStore().items).toHaveLength(2);
  });

    it("highlights the fields that are missing or invalid", async () => {
    await mountDialog();

    await setField('[data-testid="transfer-item-quantity"]', "0");
    await click('[data-testid="transfer-confirm"]');

    const invalid = (testId: string) =>
      query(`[data-testid="${testId}"]`)?.getAttribute("aria-invalid");

    expect(invalid("transfer-item-category")).toBe("true");
    expect(invalid("transfer-item-quantity")).toBe("true");
    expect(invalid("transfer-item-unit")).not.toBe("true");
    expect(invalid("transfer-item-expiration")).not.toBe("true");
  });
  
});