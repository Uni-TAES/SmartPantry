import { beforeEach, describe, expect, it } from "vitest";
import { mount } from "@vue/test-utils";
import { createPinia, setActivePinia } from "pinia";
import { createMemoryHistory } from "vue-router";
import { createAppRouter } from "@/router";
import { useProfileStore } from "@/stores/profile";
import Settings from "@/pages/Settings.vue";

function seedProfile(name: string, isDefault: boolean) {
  return useProfileStore().createProfile({
    name, servingCount: 2, dietaryLifestyle: "None",
    allergies: [], noAllergies: true,
    excludedIngredients: [], noExcludedIngredients: true,
    isDefault,
  });
}

describe("Settings page", () => {
  beforeEach(() => setActivePinia(createPinia()));

  function mountPage() {
    return mount(Settings, {
      global: { plugins: [createAppRouter(createMemoryHistory())] },
    });
  }

  it("lists all profiles and marks the active one", () => {
    seedProfile("Home", true);
    seedProfile("Parents", false);
    const wrapper = mountPage();

    expect(wrapper.text()).toContain("Home");
    expect(wrapper.text()).toContain("Parents");
    expect(wrapper.findAll('[data-testid="active-profile-badge"]')).toHaveLength(1);
  });

  it("gives access to export and import", () => {
    seedProfile("Home", true);
    const wrapper = mountPage();

    expect(wrapper.find('[data-testid="export-button"]').exists()).toBe(true);
    expect(wrapper.find('[data-testid="import-button"]').exists()).toBe(true);
  });
});