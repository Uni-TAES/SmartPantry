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
  },
});
