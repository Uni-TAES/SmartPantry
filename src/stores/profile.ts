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

export const useProfileStore = defineStore("profile", {
  state: (): ProfileState => ({
    profiles: [],
    activeProfileId: null,
  }),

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

      this.profiles.push(newProfile);

      if (newProfile.isDefault || !this.activeProfileId) {
        this.activeProfileId = newProfile.id;
      }

      return newProfile;
    },
  },
});
