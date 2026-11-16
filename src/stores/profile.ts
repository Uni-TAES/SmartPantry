
import { defineStore } from "pinia";
import { validateProfileFields } from "./profileValidation";

export interface HouseholdProfile {
  id: string;
  name: string;
  servingCount: number;
  dietaryLifestyle: string;
  allergies: string[];
  noAllergies: boolean;
  excludedIngredients: string[];
  noExcludedIngredients: boolean;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
}

type HouseholdProfileChanges = Pick<
  HouseholdProfile,
  | "name"
  | "servingCount"
  | "dietaryLifestyle"
  | "allergies"
  | "noAllergies"
  | "excludedIngredients"
  | "noExcludedIngredients"
>;

interface ProfileState {
  profiles: HouseholdProfile[];
  activeProfileId: string | null;
}

export const useProfileStore = defineStore("profiles", {
  state: (): ProfileState => ({
    profiles: [],
    activeProfileId: null,
  }),

  actions: {
    createProfile(
      profile: Omit<HouseholdProfile, "id" | "createdAt" | "updatedAt">,
    ) {
      if (!profile.name.trim()) {
        throw new Error("Profile name is required.");
      }

      validateProfileFields(profile);

      const now = new Date().toISOString();

      const newProfile: HouseholdProfile = {
        ...profile,
        name: profile.name.trim(),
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

    deleteProfile(id: string) {
      this.profiles = this.profiles.filter(
        (profile) => profile.id !== id,
      );

      if (this.activeProfileId === id) {
        this.activeProfileId = this.profiles[0]?.id ?? null;
      }
    },

    setActiveProfile(id: string) {
      if (!this.profiles.some((profile) => profile.id === id)) {
        throw new Error("Household profile not found.");
      }

      this.activeProfileId = id;
    },

    updateProfile(id: string, changes: HouseholdProfileChanges) {
      const existingProfile = this.profiles.find(
        (profile) => profile.id === id,
      );

      if (!existingProfile) {
        throw new Error("Household profile not found.");
      }

      if (typeof changes.name !== "string") {
        throw new Error("Invalid profile name.");
      }

      validateProfileFields(changes);

      const updatedProfile: HouseholdProfile = {
        ...existingProfile,
        name: changes.name.trim() || "My Household",
        servingCount: changes.servingCount,
        dietaryLifestyle: changes.dietaryLifestyle,
        allergies: changes.allergies.map((allergy) => allergy.trim()),
        noAllergies: changes.noAllergies,
        excludedIngredients: changes.excludedIngredients.map(
          (ingredient) => ingredient.trim(),
        ),
        noExcludedIngredients: changes.noExcludedIngredients,
        updatedAt: new Date().toISOString(),
      };

      const updatedProfiles = this.profiles.map((profile) =>
        profile.id === id ? updatedProfile : profile,
      );

      // Persist before publishing the update so a storage failure leaves state intact.
      localStorage.setItem(
        "profiles",
        JSON.stringify({
          profiles: updatedProfiles,
          activeProfileId: this.activeProfileId,
        }),
      );
      this.profiles = updatedProfiles;

      return updatedProfile;
    },
  },

  persist: {
    afterHydrate({ store }) {
      if (!Array.isArray(store.profiles)) {
        store.profiles = [];
        store.activeProfileId = null;
      }
    },
  },
});
