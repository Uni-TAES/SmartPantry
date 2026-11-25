
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { flushPromises, mount, type VueWrapper } from "@vue/test-utils";
import { createPinia, setActivePinia } from "pinia";
import { createMemoryHistory } from "vue-router";
import type { Component } from "vue";

import DesktopNavigation from "../DesktopNavigation.vue";
import MobileNavigation from "../MobileNavigation.vue";
import { createAppRouter } from "../../router";
import { useProfileStore } from "../../stores/profile";

async function mountNavigation(component: Component) {
    const pinia = createPinia();
    setActivePinia(pinia);

    useProfileStore().createProfile({
        name: "Test Household",
        servingCount: 4,
        dietaryLifestyle: "None",
        allergies: [],
        noAllergies: true,
        excludedIngredients: [],
        noExcludedIngredients: true,
        isDefault: true,
    });

    const router = createAppRouter(createMemoryHistory());

    await router.push("/dashboard");
    await router.isReady();

    const wrapper = mount(component, {
        global: {
            plugins: [pinia, router],
        },
    });

    return { wrapper, router };
}

describe.each([
    {
        name: "Desktop",
        component: DesktopNavigation,
        profileTestId: "desktop-navigation-profile",
        dashboardLinkLabel: "SmartPantry",
    },
    {
        name: "Mobile",
        component: MobileNavigation,
        profileTestId: "mobile-navigation-profile",
        dashboardLinkLabel: "Dashboard",
    },
])(
    "$name navigation",
    ({ component, profileTestId, dashboardLinkLabel }) => {
        let wrapper: VueWrapper;
        let router: ReturnType<typeof createAppRouter>;

        beforeEach(async () => {
            ({ wrapper, router } = await mountNavigation(component));
        });

        afterEach(() => {
            wrapper?.unmount();
        });

        it("provides links to the main pages", () => {
            expect(wrapper.get('a[href="/dashboard"]').text())
                .toBe(dashboardLinkLabel);

            expect(wrapper.get('a[href="/pantry"]').text())
                .toContain("Pantry");

            expect(wrapper.get(`[data-testid="${profileTestId}"]`).exists())
                .toBe(true);

            const dashboardLink = wrapper
                .findAll('a[href="/dashboard"]')
                .find((link) => link.text() === "Dashboard");

            expect(dashboardLink).toBeDefined();
            expect(dashboardLink!.attributes("aria-current")).toBe("page");

            expect(
                wrapper
                    .get(`[data-testid="${profileTestId}"]`)
                    .attributes("aria-current"),
            ).toBeUndefined();
        });

        it("opens Pantry and marks it as the current page", async () => {
            await wrapper.get('a[href="/pantry"]').trigger("click");
            await flushPromises();

            expect(router.currentRoute.value.path).toBe("/pantry");

            expect(wrapper.get('a[href="/pantry"]').attributes("aria-current"))
                .toBe("page");

            expect(
                wrapper
                    .get(`[data-testid="${profileTestId}"]`)
                    .attributes("aria-current"),
            ).toBeUndefined();
        });

        it.each([
            "/profiles",
            "/profiles/new",
            "/profiles/test-profile/edit",
        ])("keeps Profile active on %s", async (path) => {
            await router.push(path);
            await flushPromises();

            expect(router.currentRoute.value.path).toBe(path);

            expect(
                wrapper
                    .get(`[data-testid="${profileTestId}"]`)
                    .attributes("aria-current"),
            ).toBe("page");

            expect(
                wrapper.get('a[href="/pantry"]').attributes("aria-current"),
            ).toBeUndefined();
        });

        it("hides navigation during onboarding", async () => {
            useProfileStore().$reset();

            await router.push("/onboarding");
            await flushPromises();

            expect(router.currentRoute.value.path).toBe("/onboarding");
            expect(wrapper.find("nav").exists()).toBe(false);
        });

        it("redirects users without a profile to onboarding", async () => {
            useProfileStore().$reset();

            await router.push("/pantry");
            await flushPromises();

            expect(router.currentRoute.value.path).toBe("/onboarding");
            expect(wrapper.find("nav").exists()).toBe(false);
        });
    },
);

describe("Desktop navigation", () => {
    let wrapper: VueWrapper;
    let router: ReturnType<typeof createAppRouter>;

    beforeEach(async () => {
        ({ wrapper, router } = await mountNavigation(DesktopNavigation));
    });

    afterEach(() => {
        wrapper?.unmount();
    });

    it("returns to Dashboard when clicking SmartPantry", async () => {
        await router.push("/pantry");
        await flushPromises();

        await wrapper
            .get('a[aria-label="SmartPantry — Dashboard"]')
            .trigger("click");

        await flushPromises();

        expect(router.currentRoute.value.path).toBe("/dashboard");
    });
});
