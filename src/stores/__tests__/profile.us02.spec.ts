import { beforeEach, describe, expect, it } from "vitest";
import { createPinia, setActivePinia } from "pinia";
import { createApp, nextTick } from "vue";
import piniaPluginPersistedstate from "pinia-plugin-persistedstate";
import { useProfileStore } from "../profile";

function activatePersistedPinia() {
  const pinia = createPinia();
  pinia.use(piniaPluginPersistedstate);
  createApp({}).use(pinia);
  setActivePinia(pinia);
}

const newProfile = {
  name: "Kids",
  servingCount: 2,
  dietaryLifestyle: "Vegetarian",
  allergies: ["Peanuts"],
  noAllergies: false,
  excludedIngredients: ["Mushrooms"],
  noExcludedIngredients: false,
  isDefault: false,
};

describe("Profile store - multiple profiles (US02)", () => {
  beforeEach(() => {
    localStorage.clear();
    activatePersistedPinia();
  });

  it("adds a new profile to the list with the same fields", () => {
    const store = useProfileStore();

    const created = store.createProfile(newProfile);

    expect(store.profiles).toHaveLength(1);
    expect(store.profiles[0]).toMatchObject(newProfile);
    expect(created.id).toBeTruthy();
  });

  it("persists the new profile in localStorage", async () => {
    const store = useProfileStore();

    store.createProfile(newProfile);

    await nextTick();
    const stored = JSON.parse(localStorage.getItem("profiles") ?? "{}");

    expect(stored.profiles).toHaveLength(1);
    expect(stored.profiles[0].name).toBe("Kids");
  });

  it("keeps the current active profile when a non-default one is created", () => {
    const store = useProfileStore();

    const first = store.createProfile({
      ...newProfile,
      name: "Home",
      isDefault: true,
    });
    store.createProfile(newProfile);

    expect(store.profiles).toHaveLength(2);
    expect(store.activeProfileId).toBe(first.id);
  });

  it("sets a newly created profile as active", () => {
    const store = useProfileStore();

    store.createProfile({ ...newProfile, name: "Home", isDefault: true });
    const second = store.createProfile(newProfile);

    store.setActiveProfile(second.id);

    expect(store.activeProfileId).toBe(second.id);
  });

  it("persists the active profile in localStorage", async () => {
    const store = useProfileStore();

    store.createProfile({ ...newProfile, name: "Home", isDefault: true });
    const second = store.createProfile(newProfile);

    store.setActiveProfile(second.id);

    await nextTick();
    const stored = JSON.parse(localStorage.getItem("profiles") ?? "{}");

    expect(stored.activeProfileId).toBe(second.id);
  });

  it("throws when activating a profile that does not exist", () => {
    const store = useProfileStore();

    expect(() => store.setActiveProfile("does-not-exist")).toThrow(
      "Household profile not found.",
    );
  });

  it("rejects a profile with an empty name", () => {
    const store = useProfileStore();

    expect(() => store.createProfile({ ...newProfile, name: "   " })).toThrow(
      "Profile name is required.",
    );
    expect(store.profiles).toHaveLength(0);
  });

  it("rejects an invalid serving count", () => {
    const store = useProfileStore();

    expect(() =>
      store.createProfile({ ...newProfile, servingCount: 3 }),
    ).toThrow("Invalid serving count.");
  });

  it("rejects empty entries in the allergies list", () => {
    const store = useProfileStore();

    expect(() =>
      store.createProfile({ ...newProfile, allergies: ["Peanuts", ""] }),
    ).toThrow("Invalid allergies or excluded ingredients.");
  });
});
