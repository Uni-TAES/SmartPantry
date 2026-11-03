import { createRouter, createWebHistory, type RouterHistory } from "vue-router";
import Onboarding from "../pages/Onboarding.vue";
import Dashboard from "../pages/Dashboard.vue";
import Profile from "../pages/Profile.vue";
import { useProfileStore } from "../stores/profile";

export function createAppRouter(history: RouterHistory = createWebHistory()) {
  const router = createRouter({
    history,
    routes: [
      {
        path: "/dashboard",
        component: Dashboard,
      },
      {
        path: "/onboarding",
        component: Onboarding,
      },
      {
        path: "/profile",
        component: Profile,
      },
    ],
  });

  router.beforeEach((to) => {
    const profileStore = useProfileStore();
    const onboardingCompleted = profileStore.profiles.length > 0;

    if (to.path === "/") {
      return onboardingCompleted ? "/dashboard" : "/onboarding";
    }

    if (onboardingCompleted && to.path === "/onboarding") {
      return "/dashboard";
    }

    if (
      !onboardingCompleted &&
      (to.path === "/dashboard" || to.path === "/profile")
    ) {
      return "/onboarding";
    }
  });

  return router;
}

export default createAppRouter();
