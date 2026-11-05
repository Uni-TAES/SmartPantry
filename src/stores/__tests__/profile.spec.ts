import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createPinia, setActivePinia } from "pinia";
import { useProfileStore } from "../profile";

describe("Profile Store", () => {
  beforeEach(() => {
    localStorage.clear();
    setActivePinia(createPinia());

    vi.stubGlobal("crypto", {
      randomUUID: vi.fn(() => "profile-123"),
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
    excludedIngredients: ["Mushrooms"],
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
            excludedIngredients: ["Mushrooms"],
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

      const consoleError = vi
        .spyOn(console, "error")
        .mockImplementation(() => {});

      const profileStore = useProfileStore();

      expect(profileStore.profiles).toEqual([]);
      expect(profileStore.activeProfileId).toBeNull();
      expect(consoleError).toHaveBeenCalledWith(
        "Failed to load profiles:",
        expect.any(Error),
      );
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
      expect(profileStore.activeProfileId).toBe("profile-123");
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
        excludedIngredients: ["Mushrooms"],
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

    it("should persist the profile to localStorage", () => {
      const profileStore = useProfileStore();

      profileStore.createProfile(createProfileData());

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

  it("should persist the deletion to localStorage", () => {
    const profileStore = useProfileStore();

    profileStore.createProfile(createProfileData());
    profileStore.deleteProfile("profile-123");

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

});
