import { beforeEach, describe, expect, it } from "vitest";
import { createMemoryHistory } from "vue-router";
import { createPinia, setActivePinia } from "pinia";

import { createAppRouter } from "../index";
import { useProfileStore } from "../../stores/profile";

describe("Router navigation", () => {
  let router: ReturnType<typeof createAppRouter>;

  beforeEach(() => {
    localStorage.clear();
    setActivePinia(createPinia());

    router = createAppRouter(createMemoryHistory());
  });

  it("shows the not-found route for an unknown URL without a profile", async () => {
    await router.push("/unknown/page");

    expect(router.currentRoute.value.name).toBe("not-found");
    expect(router.currentRoute.value.path).toBe("/unknown/page");
  });

  describe("New users", () => {
    it("should redirect from the root path to onboarding", async () => {
      await router.push("/");

      expect(router.currentRoute.value.path).toBe("/onboarding");
    });

    it("should redirect dashboard access to onboarding", async () => {
      await router.push("/dashboard");

      expect(router.currentRoute.value.path).toBe("/onboarding");
    });

    it("should allow access to onboarding", async () => {
      await router.push("/onboarding");

      expect(router.currentRoute.value.path).toBe("/onboarding");
    });

    it("should redirect profile management access to onboarding", async () => {
      await router.push("/profiles");

      expect(router.currentRoute.value.path).toBe("/onboarding");
    });

    it("should redirect new profile access to onboarding", async () => {
      await router.push("/profiles/new");

      expect(router.currentRoute.value.path).toBe("/onboarding");
    });

    it("should redirect shopping list access to onboarding", async () => {
      await router.push("/shopping-list");

      expect(router.currentRoute.value.path).toBe("/onboarding");
    });

    it("redirects Sous-Chef access to onboarding when there are no profiles", async () => {
      await router.push("/sous-chef");

      expect(router.currentRoute.value.path).toBe("/onboarding");
    });
  });

  describe("Returning users", () => {
    beforeEach(() => {
      const profileStore = useProfileStore();

      profileStore.profiles = [
        {
          id: "profile-123",
          name: "My Household",
          servingCount: 4,
          dietaryLifestyle: "None",
          allergies: ["Peanuts"],
          noAllergies: false,
          excludedIngredients: [],
          noExcludedIngredients: true,
          isDefault: true,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      ];
    });

    it("should redirect from the root path to dashboard", async () => {
      await router.push("/");

      expect(router.currentRoute.value.path).toBe("/dashboard");
    });

    it("should redirect onboarding access to dashboard", async () => {
      await router.push("/onboarding");

      expect(router.currentRoute.value.path).toBe("/dashboard");
    });

    it("should allow access to dashboard", async () => {
      await router.push("/dashboard");

      expect(router.currentRoute.value.path).toBe("/dashboard");
    });

    it("should allow access to profile management", async () => {
      await router.push("/profiles");

      expect(router.currentRoute.value.path).toBe("/profiles");
    });

    it("should allow access to the new profile form", async () => {
      await router.push("/profiles/new");

      expect(router.currentRoute.value.path).toBe("/profiles/new");
    });

    it("should allow access to the shopping list", async () => {
      await router.push("/shopping-list");

      expect(router.currentRoute.value.path).toBe("/shopping-list");
    });

    it("redirects Sous-Chef access to profile selection without an active profile", async () => {
      useProfileStore().activeProfileId = null;

      await router.push("/sous-chef");

      expect(router.currentRoute.value.path).toBe("/profiles");
    });

    it("allows Sous-Chef access with an active profile", async () => {
      useProfileStore().activeProfileId = "profile-123";

      await router.push("/sous-chef");

      expect(router.currentRoute.value.name).toBe("sous-chef");
    });
  });
});
