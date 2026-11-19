import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mount, type VueWrapper } from "@vue/test-utils";
import { createPinia, setActivePinia } from "pinia";
import { defineComponent, nextTick } from "vue";
import { useExpirationClock } from "../../../composables/useExpirationClock";

import ExpirationAlerts from "../ExpirationAlerts.vue";
import { usePantryStore } from "@/stores/pantry";

function seed(products: Array<{ name: string; date: Date | null }>) {
  usePantryStore().$patch({
    products: products.map((p, index) => ({
      id: String(index),
      name: p.name,
      storage: "Fridge",
      quantity: "1",
      measurementUnit: "unit",
      expirationDate: p.date,
    })),
  });
}

describe("ExpirationAlerts", () => {
  let clockWrapper: VueWrapper | undefined;

  const ClockHarness = defineComponent({
    setup() {
      useExpirationClock();
      return () => null;
    },
  });

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2027, 0, 14, 10, 0, 0));
    clockWrapper = mount(ClockHarness);
    setActivePinia(createPinia());
  });

  afterEach(() => {
    clockWrapper?.unmount();
    clockWrapper = undefined;
    vi.useRealTimers();
  });

  it("shows the empty state when no product is close to expiring", () => {
    seed([{ name: "Rice", date: new Date(2027, 0, 30) }]);

    const wrapper = mount(ExpirationAlerts);

    expect(wrapper.find('[data-testid="expiration-alerts-empty"]').exists()).toBe(true);
    expect(wrapper.findAll('[data-testid="expiration-alert-item"]')).toHaveLength(0);
  });

  it("lists products expiring within 48 hours with name and date", () => {
    seed([
      { name: "Milk", date: new Date(2027, 0, 14) },
      { name: "Yogurt", date: new Date(2027, 0, 15) },
      { name: "Rice", date: new Date(2027, 0, 30) },
    ]);

    const wrapper = mount(ExpirationAlerts);
    const items = wrapper.findAll('[data-testid="expiration-alert-item"]');

    expect(items).toHaveLength(2);
    expect(items[0].find('[data-testid="expiration-alert-name"]').text()).toBe("Milk");
    expect(items[0].find('[data-testid="expiration-alert-date"]').text()).toContain("2027");
    expect(wrapper.text()).not.toContain("Rice");
  });

  it("shows expired products in a separate section", () => {
    seed([{ name: "Bread", date: new Date(2027, 0, 10) }]);

    const wrapper = mount(ExpirationAlerts);

    expect(wrapper.find('[data-testid="expiration-alerts-expired"]').text()).toContain("Bread");
    expect(wrapper.find('[data-testid="expiration-alerts-soon"]').text()).not.toContain("Bread");
  });

  it("removes a product when its expiration date moves outside the window", async () => {
    seed([{ name: "Milk", date: new Date(2027, 0, 14) }]);

    const wrapper = mount(ExpirationAlerts);

    expect(wrapper.findAll('[data-testid="expiration-alert-item"]')).toHaveLength(1);

    usePantryStore().products[0].expirationDate = new Date(2027, 0, 30);
    await nextTick();

    expect(wrapper.findAll('[data-testid="expiration-alert-item"]')).toHaveLength(0);
  });

  it("recalculates when the page becomes visible again", async () => {
    seed([{ name: "Milk", date: new Date(2027, 0, 14) }]);

    const wrapper = mount(ExpirationAlerts);

    expect(wrapper.find('[data-testid="expiration-alerts-soon"]').text()).toContain("Milk");

    vi.setSystemTime(new Date(2027, 0, 15, 10, 0, 0));
    document.dispatchEvent(new Event("visibilitychange"));
    await nextTick();

    expect(wrapper.find('[data-testid="expiration-alerts-expired"]').text()).toContain("Milk");

    wrapper.unmount();
  });
});