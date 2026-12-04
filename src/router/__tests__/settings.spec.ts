import { describe, expect, it } from "vitest";
import { createMemoryHistory } from "vue-router";
import { createAppRouter } from "@/router";

describe("Settings route", () => {
  it("is available from the main navigation", () => {
    const router = createAppRouter(createMemoryHistory());
    const route = router.getRoutes().find((r) => r.path === "/settings");

    expect(route?.meta.navigation?.label).toBe("Settings");
    expect(route?.meta.requiresProfile).toBe(true);
  });
});