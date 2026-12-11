
import {
  createRouter,
  createWebHistory,
  type RouterHistory,
} from "vue-router";

import Onboarding from "../pages/Onboarding.vue";
import Dashboard from "../pages/Dashboard.vue";
import Profile from "../pages/Profile.vue";
import EditProfile from "../pages/EditProfile.vue";
import CreateProfile from "../pages/CreateProfile.vue";
import Profiles from "../pages/Profiles.vue";

import Pantry from "@/pages/Pantry.vue";
import ShoppingList from "@/pages/ShoppingList.vue";
import SousChef from "@/pages/SousChef.vue";

import Recipe from "@/pages/Recipe.vue";
import RecipeDetails from "@/pages/RecipeDetails.vue";
import RecipeBook from "@/pages/RecipeBook.vue";
import CookMode from "@/pages/CookMode.vue";
import NotFound from "@/pages/NotFound.vue";
import SettingsPage from "@/pages/Settings.vue";

import {
  House,
  Package,
  User,
  ShoppingCart,
  ChefHat,
  Settings,
} from "lucide-vue-next";

import { useProfileStore } from "../stores/profile.ts";

export function createAppRouter(
  history: RouterHistory = createWebHistory(),
) {
  const router = createRouter({
    history,
    routes: [
      {
        path: "/",
        redirect: () =>
          useProfileStore().profiles.length > 0 ? "/dashboard" : "/onboarding",
      },
      {
        path: "/dashboard",
        component: Dashboard,
        meta: {
          hideAppBar: true,
          navigation: {
            label: "Dashboard",
            icon: House,
            order: 1,
          },
        },
      },
      {
        path: "/onboarding",
        component: Onboarding,
        meta: {
          hideAppBar: true,
          hideNavigation: true,
        },
      },
      {
        path: "/profile",
        component: Profile,
        meta: {
          hideAppBar: true,
          navigation: {
            label: "Profile",
            icon: User,
            order: 3,
          },
        },
      },
      {
        path: "/profiles",
        name: "profiles",
        component: Profiles,
        meta: {
          requiresProfile: true,
          navigationParent: "/profile",
        },
      },
      {
        path: "/profiles/new",
        name: "create-profile",
        component: CreateProfile,
        meta: {
          requiresProfile: true,
          navigationParent: "/profile",
        },
      },
      {
        path: "/profiles/:id/edit",
        name: "edit-profile",
        component: EditProfile,
        meta: {
          requiresProfile: true,
          navigationParent: "/profile",
        },
      },
      {
        path: "/pantry",
        name: "pantry",
        component: Pantry,
        meta: {
          requiresProfile: true,
          hideAppBar: true,
          navigation: {
            label: "Pantry",
            icon: Package,
            order: 2,
          },
        },
      },
      {
        path: "/shopping-list",
        name: "shopping-list",
        component: ShoppingList,
        meta: {
          requiresProfile: true,
          hideAppBar: true,
          navigation: {
            label: "Shopping list",
            icon: ShoppingCart,
            order: 4,
          },
        },
      },
      {
        path: "/sous-chef",
        name: "sous-chef",
        component: SousChef,
        meta: {
          requiresProfile: true,
          hideAppBar: true,
          navigationParent: "/dashboard",
        },
      },
      {
        path: "/recipes",
        name: "recipes",
        component: Recipe,
        meta: {
          requiresProfile: true,
          hideAppBar: true,
          navigation: {
            label: "Recipes",
            icon: ChefHat,
            order: 5,
          },
        },
      },
      {
        path: "/recipes/book",
        name: "recipe-book",
        component: RecipeBook,
        meta: {
          requiresProfile: true,
          hideAppBar: true,
          navigationParent: "/recipes",
        },
      },
      {
        path: "/recipes/:id/cook",
        name: "recipe-cook-mode",
        component: CookMode,
        meta: {
          requiresProfile: true,
          hideAppBar: true,
          hideNavigation: true,
          navigationParent: "/recipes",
        },
      },
      {
        path: "/recipes/:id",
        name: "recipe-details",
        component: RecipeDetails,
        meta: {
          requiresProfile: true,
          hideAppBar: true,
          navigationParent: "/recipes",
        },
      },
      {
        path: "/settings",
        name: "settings",
        component: SettingsPage,
        meta: {
          requiresProfile: true,
          hideAppBar: true,
          navigation: {
            label: "Settings",
            icon: Settings,
            order: 6,
          },
        },
      },
      {
        path: "/:pathMatch(.*)*",
        name: "not-found",
        component: NotFound,
        meta: {
          hideAppBar: true,
          hideNavigation: true,
        },
      },
    ],
  });

  router.beforeEach((to) => {
    const profileStore = useProfileStore();
    const onboardingCompleted = profileStore.profiles.length > 0;

    if (onboardingCompleted && to.path === "/onboarding") {
      return "/dashboard";
    }

    if (
      !onboardingCompleted &&
      (to.path === "/dashboard" ||
        to.path === "/profile" ||
        to.meta.requiresProfile)
    ) {
      return "/onboarding";
    }

    if (
      to.name === "sous-chef" &&
      !profileStore.profiles.some(
        (profile) => profile.id === profileStore.activeProfileId,
      )
    ) {
      return { name: "profiles" };
    }
  });

  return router;
}

export default createAppRouter();
