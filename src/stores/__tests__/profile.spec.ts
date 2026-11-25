import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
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

describe("Profile Store", () => {
  beforeEach(() => {
    localStorage.clear();
    activatePersistedPinia();

    vi.stubGlobal("crypto", {
      randomUUID: vi.fn<() => string>(() => "profile-123"),
    });
  });

  afterEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  const createProfileData = (
    overrides: Partial<
      Parameters<ReturnType<typeof useProfileStore>["createProfile"]>[0]
    > = {},
  ) => ({
    name: "My Household",
    servingCount: 4,
    dietaryLifestyle: "None",
    allergies: ["Peanuts"],
    noAllergies: false,
    excludedIngredients: ["Mushrooms"],
    noExcludedIngredients: false,
    isDefault: true,
    ...overrides,
  });

  describe("Initial state", () => {
    it("should initialize with an empty profile list when localStorage is empty", () => {
      const profileStore = useProfileStore();

      expect(profileStore.profiles).toEqual([]);
      expect(profileStore.activeProfileId).toBeNull();
    });

    it("should load existing profiles from localStorage", () => {
      const storedData = {
        profiles: [
          {
            id: "profile-123",
            name: "My Household",
            servingCount: 4,
            dietaryLifestyle: "None",
            allergies: ["Peanuts"],
            noAllergies: false,
            excludedIngredients: ["Mushrooms"],
            noExcludedIngredients: false,
            isDefault: true,
            createdAt: "2026-01-01T10:00:00.000Z",
            updatedAt: "2026-01-01T10:00:00.000Z",
          },
        ],
        activeProfileId: "profile-123",
      };

      localStorage.setItem("profiles", JSON.stringify(storedData));

      const profileStore = useProfileStore();

      expect(profileStore.profiles).toEqual(storedData.profiles);
      expect(profileStore.activeProfileId).toBe("profile-123");
    });

    it("should handle invalid JSON in localStorage", () => {
      localStorage.setItem("profiles", "invalid-json");

      const profileStore = useProfileStore();

      expect(profileStore.profiles).toEqual([]);
      expect(profileStore.activeProfileId).toBeNull();
    });

    it("should initialize with an empty profile list when stored profiles are invalid", () => {
      localStorage.setItem(
        "profiles",
        JSON.stringify({
          profiles: "invalid",
          activeProfileId: "profile-123",
        }),
      );

      const profileStore = useProfileStore();

      expect(profileStore.profiles).toEqual([]);
      expect(profileStore.activeProfileId).toBeNull();
    });
  });

  describe("Profile creation", () => {
    it("should create a profile with the expected properties", () => {
      const profileStore = useProfileStore();

      const newProfile = profileStore.createProfile(createProfileData());

      expect(newProfile).toMatchObject({
        id: "profile-123",
        name: "My Household",
        servingCount: 4,
        dietaryLifestyle: "None",
        allergies: ["Peanuts"],
        noAllergies: false,
        excludedIngredients: ["Mushrooms"],
        noExcludedIngredients: false,
        isDefault: true,
      });

      expect(newProfile.createdAt).toBeTruthy();
      expect(newProfile.updatedAt).toBe(newProfile.createdAt);
    });

    it("should generate creation and update timestamps in ISO format", () => {
      const profileStore = useProfileStore();

      const newProfile = profileStore.createProfile(createProfileData());

      expect(new Date(newProfile.createdAt).toISOString()).toBe(
        newProfile.createdAt,
      );

      expect(new Date(newProfile.updatedAt).toISOString()).toBe(
        newProfile.updatedAt,
      );
    });

    it("should add the created profile to the store", () => {
      const profileStore = useProfileStore();

      const newProfile = profileStore.createProfile(createProfileData());

      expect(profileStore.profiles).toHaveLength(1);
      expect(profileStore.profiles[0]).toEqual(newProfile);
    });

    it("should persist the profile to localStorage", async () => {
      const profileStore = useProfileStore();

      profileStore.createProfile(createProfileData());

      await nextTick();
      const storedData = JSON.parse(localStorage.getItem("profiles")!);

      expect(storedData.profiles).toHaveLength(1);
      expect(storedData.profiles[0]).toMatchObject({
        id: "profile-123",
        name: "My Household",
      });
      expect(storedData.activeProfileId).toBe("profile-123");
    });
  });

  describe("Active profile selection", () => {
    it("should set the first created profile as active", () => {
      const profileStore = useProfileStore();

      profileStore.createProfile(createProfileData({ isDefault: false }));

      expect(profileStore.activeProfileId).toBe("profile-123");
    });

    it("should set a new default profile as active", () => {
      const profileStore = useProfileStore();

      profileStore.profiles = [
        {
          id: "existing-profile",
          ...createProfileData({ isDefault: true }),
          createdAt: "2026-01-01T10:00:00.000Z",
          updatedAt: "2026-01-01T10:00:00.000Z",
        },
      ];

      profileStore.activeProfileId = "existing-profile";

      profileStore.createProfile(createProfileData({ isDefault: true }));

      expect(profileStore.activeProfileId).toBe("profile-123");
    });

    it("should preserve the active profile when creating a non-default profile", () => {
      const profileStore = useProfileStore();

      profileStore.profiles = [
        {
          id: "existing-profile",
          ...createProfileData({ isDefault: true }),
          createdAt: "2026-01-01T10:00:00.000Z",
          updatedAt: "2026-01-01T10:00:00.000Z",
        },
      ];

      profileStore.activeProfileId = "existing-profile";

      profileStore.createProfile(createProfileData({ isDefault: false }));

      expect(profileStore.activeProfileId).toBe("existing-profile");
      expect(profileStore.profiles).toHaveLength(2);
    });
  });

  describe("Profile deletion", () => {
    it("should delete the selected profile", () => {
      const profileStore = useProfileStore();

      profileStore.createProfile(createProfileData());
      profileStore.profiles.push({
        id: "profile-456",
        ...createProfileData({ name: "Second Household" }),
        createdAt: "2026-01-01T10:00:00.000Z",
        updatedAt: "2026-01-01T10:00:00.000Z",
      });

      profileStore.deleteProfile("profile-456");

      expect(profileStore.profiles).toHaveLength(1);
      expect(profileStore.profiles[0]!.id).toBe("profile-123");
    });

    it("should select another profile when deleting the active profile", () => {
      const profileStore = useProfileStore();

      profileStore.createProfile(createProfileData());

      profileStore.profiles.push({
        id: "profile-456",
        ...createProfileData({ name: "Second Household" }),
        createdAt: "2026-01-01T10:00:00.000Z",
        updatedAt: "2026-01-01T10:00:00.000Z",
      });

      profileStore.deleteProfile("profile-123");

      expect(profileStore.activeProfileId).toBe("profile-456");
      expect(profileStore.profiles).toHaveLength(1);
    });

    it("should clear the active profile when deleting the last profile", () => {
      const profileStore = useProfileStore();

      profileStore.createProfile(createProfileData());

      profileStore.deleteProfile("profile-123");

      expect(profileStore.profiles).toHaveLength(0);
      expect(profileStore.activeProfileId).toBeNull();
    });

    it("should persist the deletion to localStorage", async () => {
      const profileStore = useProfileStore();

      profileStore.createProfile(createProfileData());
      profileStore.deleteProfile("profile-123");

      await nextTick();
      const storedData = JSON.parse(localStorage.getItem("profiles")!);

      expect(storedData.profiles).toHaveLength(0);
      expect(storedData.activeProfileId).toBeNull();
    });

    it("should preserve the active profile when deleting a non-active profile", () => {
      const profileStore = useProfileStore();

      profileStore.createProfile(createProfileData());

      profileStore.profiles.push({
        id: "profile-456",
        ...createProfileData({ name: "Second Household" }),
        createdAt: "2026-01-01T10:00:00.000Z",
        updatedAt: "2026-01-01T10:00:00.000Z",
      });

      profileStore.deleteProfile("profile-456");

      expect(profileStore.activeProfileId).toBe("profile-123");
      expect(profileStore.profiles).toHaveLength(1);
      expect(profileStore.profiles[0]!.id).toBe("profile-123");
    });
  });

  describe("Profile update", () => {
    const changes = {
      name: "Updated Household",
      servingCount: 2,
      dietaryLifestyle: "Vegetarian",
      allergies: ["Shellfish"],
      noAllergies: false,
      excludedIngredients: ["Olives"],
      noExcludedIngredients: false,
    };

    beforeEach(() => {
      const profileStore = useProfileStore();

      profileStore.profiles = [
        {
          ...createProfileData(),
          id: "profile-123",
          createdAt: "2026-01-01T10:00:00.000Z",
          updatedAt: "2026-01-01T10:00:00.000Z",
        },
        {
          ...createProfileData({
            name: "Second Household",
            isDefault: false,
          }),
          id: "profile-456",
          createdAt: "2026-01-01T10:00:00.000Z",
          updatedAt: "2026-01-01T10:00:00.000Z",
        },
      ];

      profileStore.activeProfileId = "profile-123";

      localStorage.setItem(
        "profiles",
        JSON.stringify({
          profiles: profileStore.profiles,
          activeProfileId: profileStore.activeProfileId,
        }),
      );
    });

    it("should update the selected profile and preserve other data", () => {
      const profileStore = useProfileStore();
      const otherProfile = { ...profileStore.profiles[1]! };

      const dateSpy = vi
        .spyOn(Date.prototype, "toISOString")
        .mockReturnValue("2026-11-03T12:00:00.000Z");

      const updated = profileStore.updateProfile("profile-123", changes);

      expect(updated).toEqual({
        ...createProfileData(),
        ...changes,
        id: "profile-123",
        createdAt: "2026-01-01T10:00:00.000Z",
        updatedAt: "2026-11-03T12:00:00.000Z",
      });

      expect(profileStore.profiles).toHaveLength(2);
      expect(profileStore.profiles[0]).toEqual(updated);
      expect(profileStore.profiles[1]).toEqual(otherProfile);
      expect(profileStore.activeProfileId).toBe("profile-123");

      dateSpy.mockRestore();
    });

    it("should persist changes and load them in a new store", async () => {
      const profileStore = useProfileStore();

      profileStore.updateProfile("profile-123", changes);
      await nextTick();

      activatePersistedPinia();
      const reloadedStore = useProfileStore();

      expect(reloadedStore.profiles[0]).toMatchObject(changes);
      expect(reloadedStore.activeProfileId).toBe("profile-123");
    });

    it("should update an inactive profile without switching the active profile", () => {
      const profileStore = useProfileStore();
      const activeProfile = { ...profileStore.profiles[0]! };

      profileStore.updateProfile("profile-456", changes);

      expect(profileStore.profiles[1]).toMatchObject(changes);
      expect(profileStore.profiles[0]).toEqual(activeProfile);
      expect(profileStore.activeProfileId).toBe("profile-123");
    });

    it("should allow empty allergies and excluded ingredients", () => {
      const profileStore = useProfileStore();

      const updated = profileStore.updateProfile("profile-123", {
        ...changes,
        allergies: [],
        noAllergies: true,
        excludedIngredients: [],
        noExcludedIngredients: true,
      });

      expect(updated.allergies).toEqual([]);
      expect(updated.excludedIngredients).toEqual([]);
    });

    it.each([
      {
        invalidChanges: { servingCount: 0 },
        expectedError: "Invalid serving count.",
      },
      {
        invalidChanges: { dietaryLifestyle: "" },
        expectedError: "Invalid dietary lifestyle.",
      },
      {
        invalidChanges: { allergies: ["   "] },
        expectedError: "Invalid allergies or excluded ingredients.",
      },
      {
        invalidChanges: { excludedIngredients: [""] },
        expectedError: "Invalid allergies or excluded ingredients.",
      },
    ])("should reject invalid changes: %j", ({ invalidChanges, expectedError }) => {
      const profileStore = useProfileStore();
      const previousState = JSON.stringify(profileStore.$state);
      const previousStorage = localStorage.getItem("profiles");

      expect(() =>
        profileStore.updateProfile("profile-123", {
          ...changes,
          ...invalidChanges,
        }),
      ).toThrow(expectedError);

      expect(JSON.stringify(profileStore.$state)).toBe(previousState);
      expect(localStorage.getItem("profiles")).toBe(previousStorage);
    });

    it("should reject an unknown profile without changing data", () => {
      const profileStore = useProfileStore();
      const previousState = JSON.stringify(profileStore.$state);
      const previousStorage = localStorage.getItem("profiles");

      expect(() =>
        profileStore.updateProfile("missing-profile", changes),
      ).toThrow("Household profile not found.");

      expect(JSON.stringify(profileStore.$state)).toBe(previousState);
      expect(localStorage.getItem("profiles")).toBe(previousStorage);
    });

    it("should preserve data when saving fails", () => {
      const profileStore = useProfileStore();
      const previousState = JSON.stringify(profileStore.$state);
      const previousStorage = localStorage.getItem("profiles");

      vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
        throw new Error("Storage unavailable");
      });

      expect(() =>
        profileStore.updateProfile("profile-123", changes),
      ).toThrow("Storage unavailable");

      expect(JSON.stringify(profileStore.$state)).toBe(previousState);
      expect(localStorage.getItem("profiles")).toBe(previousStorage);
    });
  });

  describe("Set active profile", () => {
    it("should set an existing profile as active", () => {
      const profileStore = useProfileStore();

      profileStore.profiles = [
        {
          id: "profile-123",
          ...createProfileData(),
          createdAt: "2026-01-01T10:00:00.000Z",
          updatedAt: "2026-01-01T10:00:00.000Z",
        },
        {
          id: "profile-456",
          ...createProfileData({ name: "Second Household" }),
          createdAt: "2026-01-01T10:00:00.000Z",
          updatedAt: "2026-01-01T10:00:00.000Z",
        },
      ];

      profileStore.setActiveProfile("profile-456");

      expect(profileStore.activeProfileId).toBe("profile-456");
    });

    it("should throw when selecting a nonexistent profile", () => {
      const profileStore = useProfileStore();

      expect(() =>
        profileStore.setActiveProfile("nonexistent"),
      ).toThrow("Household profile not found.");
    });

    it("should preserve the current active profile when selecting a nonexistent profile", () => {
      const profileStore = useProfileStore();

      profileStore.activeProfileId = "profile-123";

      expect(() =>
        profileStore.setActiveProfile("nonexistent"),
      ).toThrow("Household profile not found.");

      expect(profileStore.activeProfileId).toBe("profile-123");
    });
  });

  describe("Profile creation validation", () => {
    it("should reject an empty profile name", () => {
      const profileStore = useProfileStore();

      expect(() =>
        profileStore.createProfile(
          createProfileData({ name: "" }),
        ),
      ).toThrow("Profile name is required.");
    });

    it("should reject a whitespace-only profile name", () => {
      const profileStore = useProfileStore();

      expect(() =>
        profileStore.createProfile(
          createProfileData({ name: "   " }),
        ),
      ).toThrow("Profile name is required.");
    });

    it("should not add a profile when validation fails", () => {
      const profileStore = useProfileStore();

      expect(() =>
        profileStore.createProfile(
          createProfileData({ name: "" }),
        ),
      ).toThrow("Profile name is required.");

      expect(profileStore.profiles).toHaveLength(0);
      expect(profileStore.activeProfileId).toBeNull();
    });

    it("should trim whitespace from the profile name", () => {
      const profileStore = useProfileStore();

      const profile = profileStore.createProfile(
        createProfileData({ name: "  My Household  " }),
      );

      expect(profile.name).toBe("My Household");
    });
  });
});