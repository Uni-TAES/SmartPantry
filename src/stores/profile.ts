import { defineStore } from "pinia";

export interface HouseholdProfile {
  id: string;
  name: string;
  servingCount: number;
  dietaryLifestyle: string;
  allergies: string[];
  excludedIngredients: string[];
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
}

type HouseholdProfileChanges = Pick<
  HouseholdProfile,
    "name"
  | "servingCount"
  | "dietaryLifestyle"
  | "allergies"
  | "excludedIngredients"
>;

interface ProfileState {
  profiles: HouseholdProfile[];
  activeProfileId: string | null;
}

function loadProfiles(): ProfileState {
  try {
    const stored = localStorage.getItem("profiles");

    if (!stored) {
      return {
        profiles: [],
        activeProfileId: null,
      };
    }

    const data = JSON.parse(stored);

    return {
      profiles: Array.isArray(data.profiles) ? data.profiles : [],
      activeProfileId: data.activeProfileId ?? null,
    };
  } catch (error) {
    console.error("Failed to load profiles:", error);

    return {
      profiles: [],
      activeProfileId: null,
    };
  }
}

export const useProfileStore = defineStore("profile", {
  state: (): ProfileState => loadProfiles(),

  actions: {
    createProfile(
      profile: Omit<HouseholdProfile, "id" | "createdAt" | "updatedAt">,
    ) {
      const now = new Date().toISOString();

      const newProfile: HouseholdProfile = {
        ...profile,
        id: crypto.randomUUID(),
        createdAt: now,
        updatedAt: now,
      };

      const profiles = [...this.profiles, newProfile];

      const activeProfileId =
        newProfile.isDefault || !this.activeProfileId
          ? newProfile.id
          : this.activeProfileId;

      localStorage.setItem(
        "profiles",
        JSON.stringify({
          profiles,
          activeProfileId,
        }),
      );

      this.profiles = profiles;
      this.activeProfileId = activeProfileId;

      return newProfile;
    },

    updateProfile(
      id: string, changes: HouseholdProfileChanges
    ) {
      const existingProfile = this.profiles.find(
        (profile) => profile.id === id,
      );

      if (!existingProfile) {
        throw new Error("Household profile not found.");
      }

      const allowedServingCounts = [1, 2, 4, 6];
      const allowedLifestyles = ["None", "Vegetarian", "Vegan"];

      if (!allowedServingCounts.includes(changes.servingCount)) {
        throw new Error("Invalid serving count.");
      }

      if (!allowedLifestyles.includes(changes.dietaryLifestyle)) {
        throw new Error("Invalid dietary lifestyle.");
      }

      const lists = [
        changes.allergies,
        changes.excludedIngredients,
      ];

      if (
        !lists.every(
          (list) =>
            Array.isArray(list) &&
            list.every(
              (item) =>
                typeof item === "string" && item.trim().length > 0,
            ),
        )
      ) {
        throw new Error("Invalid allergies or excluded ingredients.");
      }

      const updatedProfile: HouseholdProfile = {
        ...existingProfile,
        name: changes.name.trim() || "My Household",
        servingCount: changes.servingCount,
        dietaryLifestyle: changes.dietaryLifestyle,
        allergies: changes.allergies.map((allergy) => allergy.trim()),
        excludedIngredients: changes.excludedIngredients.map(
          (ingredient) => ingredient.trim(),
        ),
        updatedAt: new Date().toISOString(),
      };

      const profiles = this.profiles.map((profile) =>
        profile.id === id ? updatedProfile : profile,
      );

      localStorage.setItem(
        "profiles",
        JSON.stringify({
          profiles,
          activeProfileId: this.activeProfileId,
        }),
      );

      this.profiles = profiles;

      return updatedProfile;
    }


  },
});
