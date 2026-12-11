import { afterEach, describe, expect, it, vi } from "vitest";
import { defineComponent, h } from "vue";
import { mount } from "@vue/test-utils";
import { useOnlineStatus } from "../useOnlineStatus";

function setOnLine(value: boolean) {
  vi.spyOn(navigator, "onLine", "get").mockReturnValue(value);
}

function mountHost() {
  const Host = defineComponent({
    setup() {
      const { isOnline } = useOnlineStatus();
      return () => h("p", { "data-testid": "status" }, isOnline.value ? "online" : "offline");
    },
  });
  return mount(Host);
}

describe("useOnlineStatus", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("starts online when the browser is online", () => {
    setOnLine(true);
    expect(mountHost().get('[data-testid="status"]').text()).toBe("online");
  });

  it("starts offline when the browser is offline", () => {
    setOnLine(false);
    expect(mountHost().get('[data-testid="status"]').text()).toBe("offline");
  });

  it("follows the offline and online events", async () => {
    setOnLine(true);
    const wrapper = mountHost();

    setOnLine(false);
    window.dispatchEvent(new Event("offline"));
    await wrapper.vm.$nextTick();
    expect(wrapper.get('[data-testid="status"]').text()).toBe("offline");

    setOnLine(true);
    window.dispatchEvent(new Event("online"));
    await wrapper.vm.$nextTick();
    expect(wrapper.get('[data-testid="status"]').text()).toBe("online");
  });

  it("stops listening after unmount", async () => {
    setOnLine(true);
    const wrapper = mountHost();
    const remove = vi.spyOn(window, "removeEventListener");

    wrapper.unmount();

    expect(remove).toHaveBeenCalledWith("online", expect.any(Function));
    expect(remove).toHaveBeenCalledWith("offline", expect.any(Function));
  });
});
