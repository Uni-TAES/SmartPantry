import type { Component } from "vue";

declare module "vue-router" {
  interface RouteMeta {
    requiresProfile?: boolean;
    navigationParent?: string;
    hideNavigation?: boolean;
    hideAppBar?: boolean
    navigation?: {
      label: string;
      icon: Component;
      order: number;
    };
  }
}

export { };
