import { describe, it, expect, beforeEach } from "vitest";
import { mount } from "@vue/test-utils";
import { createPinia, setActivePinia } from "pinia";

import ProfileSwitcher from "@/components/ProfileSwitcher.vue";
import { useProfileStore } from "@/stores/profile";

describe("ProfileSwitcher", () => {
  let profileStore: ReturnType<typeof useProfileStore>;

  beforeEach(() => {
    setActivePinia(createPinia());

    profileStore = useProfileStore();

    profileStore.$patch({
      profiles: [
        { id: "1", name: "Household 1" },
        { id: "2", name: "Household 2" },
      ],
      activeProfileId: "1",
    });
  });

  it("renders the active household label", () => {
    const wrapper = mount(ProfileSwitcher);

    expect(wrapper.find('[data-testid="active_household_label"]').text()).toBe(
      "Active household:",
    );
  });

  it("renders all available profiles as options", () => {
    const wrapper = mount(ProfileSwitcher);

    const options = wrapper.findAll("option");

    expect(options).toHaveLength(2);
    expect(options[0].text()).toBe("Household 1");
    expect(options[1].text()).toBe("Household 2");
  });

  it("selects the active profile in the dropdown", () => {
    const wrapper = mount(ProfileSwitcher);

    expect((wrapper.find("select").element as HTMLSelectElement).value).toBe(
      "1",
    );
  });

  it("displays the active profile name", () => {
    const wrapper = mount(ProfileSwitcher);

    expect(wrapper.text()).toContain("Household 1");
  });

  it("does not display a profile name when there is no active profile", () => {
    profileStore.activeProfileId = null;

    const wrapper = mount(ProfileSwitcher);

    expect(wrapper.find("span").exists()).toBe(false);
  });
});
