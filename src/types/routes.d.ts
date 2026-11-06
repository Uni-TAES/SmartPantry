import type { Component } from "vue";

declare module "vue-router" {
  interface RouteMeta {
    requiresProfile?: boolean;
    hideMobileNavigation?: boolean;
    navigation?: {
      label: string;
      icon: Component;
      order: number;
    };
  }
}

export {};
