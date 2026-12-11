import { afterEach, describe, expect, it, vi } from "vitest";
import { mount } from "@vue/test-utils";
import OfflineBanner from "../OfflineBanner.vue";

describe("OfflineBanner", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("is hidden while online", () => {
    vi.spyOn(navigator, "onLine", "get").mockReturnValue(true);
    expect(mount(OfflineBanner).find('[data-testid="offline-banner"]').exists()).toBe(false);
  });

  it("tells the user the app keeps working while offline", () => {
    vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
    const banner = mount(OfflineBanner).get('[data-testid="offline-banner"]');

    expect(banner.attributes("role")).toBe("status");
    expect(banner.text()).toContain("You are offline");
    expect(banner.text()).toContain("still available");
    expect(banner.text()).toContain("pantry and shopping list");
    expect(banner.text()).not.toContain("recipes");
  });

  it("appears and disappears when the connection changes", async () => {
    const onLine = vi.spyOn(navigator, "onLine", "get").mockReturnValue(true);
    const wrapper = mount(OfflineBanner);

    onLine.mockReturnValue(false);
    window.dispatchEvent(new Event("offline"));
    await wrapper.vm.$nextTick();
    expect(wrapper.find('[data-testid="offline-banner"]').exists()).toBe(true);

    onLine.mockReturnValue(true);
    window.dispatchEvent(new Event("online"));
    await wrapper.vm.$nextTick();
    expect(wrapper.find('[data-testid="offline-banner"]').exists()).toBe(false);
  });
});
