import { createRouter, createWebHistory } from "vue-router";
import Onboarding from "../pages/Onboarding.vue";
import Dashboard from "../pages/Dashboard.vue";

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

router.beforeEach((to, from, next) => {
  const onboardingCompleted =
    localStorage.getItem("onboardingCompleted") === "true";

  // Returning users cannot access onboarding
  if (onboardingCompleted && to.path === "/onboarding") {
    next("/dashboard");
    return;
  }

  // New users must complete onboarding first
  if (!onboardingCompleted && to.path === "/dashboard") {
    next("/onboarding");
    return;
  }

  next();
});

export default router;
