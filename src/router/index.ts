import { createRouter, createWebHistory } from "vue-router";
import Onboarding from "../pages/Onboarding.vue";
import Dashboard from "../pages/Dashboard.vue";

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: "/",
      component: Dashboard,
    },
    {
      path: "/onboarding",
      component: Onboarding,
    },
  ],
});

router.beforeEach((to) => {
  const storedProfiles = localStorage.getItem("profiles");

  let hasCompletedOnboarding = false;

  if (storedProfiles) {
    try {
      const profiles = JSON.parse(storedProfiles);

      hasCompletedOnboarding =
        Array.isArray(profiles) &&
        profiles.some((profile) => profile.isDefault === true);
    } catch (error) {
      console.error("Invalid stored profiles:", error);
    }
  }

  // User hasn't completed onboarding: redirect to onboarding
  if (to.path === "/" && !hasCompletedOnboarding) {
    return "/onboarding";
  }

  // User has completed onboarding: prevent returning to onboarding
  if (to.path === "/onboarding" && hasCompletedOnboarding) {
    return "/";
  }

  return true;
});

export default router;
