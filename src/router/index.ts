import { createRouter, createWebHistory } from "vue-router";
import Onboarding from "../pages/Onboarding.vue";
import Dashboard from "../pages/Dashboard.vue";
import { useProfileStore } from "../stores/profile";

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: "/dashboard",
      component: Dashboard,
    },
    {
      path: "/onboarding",
      component: Onboarding,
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

  if (!onboardingCompleted && to.path === "/dashboard") {
    return "/onboarding";
  }
});
export default router;
