import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { flushPromises, mount, type VueWrapper } from "@vue/test-utils";
import { createPinia, setActivePinia } from "pinia";
import { createMemoryHistory } from "vue-router";

import MobileNavigation from "../MobileNavigation.vue";
import { createAppRouter } from "../../router";
import { useProfileStore } from "../../stores/profile";

const baseProfile = {
    servingCount: 2,
    dietaryLifestyle: "None",
    allergies: [],
    noAllergies: true,
    excludedIngredients: [],
    noExcludedIngredients: true,
};

function bodyQuery(testId: string) {
    return document.body.querySelector<HTMLElement>(`[data-testid="${testId}"]`);
}

describe("Mobile navigation profile menu", () => {
    let wrapper: VueWrapper;
    let router: ReturnType<typeof createAppRouter>;
    let profileStore: ReturnType<typeof useProfileStore>;

    beforeEach(async () => {
        const pinia = createPinia();
        setActivePinia(pinia);

        profileStore = useProfileStore();
        profileStore.createProfile({ ...baseProfile, name: "meh", isDefault: true });
        profileStore.createProfile({ ...baseProfile, name: "Weekend Household", isDefault: false });

        router = createAppRouter(createMemoryHistory());
        await router.push("/dashboard");
        await router.isReady();

        wrapper = mount(MobileNavigation, {
            attachTo: document.body,
            global: { plugins: [pinia, router] },
        });
    });

    afterEach(() => {
        wrapper?.unmount();
        document.body.innerHTML = "";
    });

    async function openMenu() {
        await wrapper.get('[data-testid="mobile-navigation-profile"]').trigger("click");
        await flushPromises();
    }

    it("shows the active profile initial in the trigger", () => {
        const trigger = wrapper.get('[data-testid="mobile-navigation-profile"]');

        expect(trigger.text()).toContain("M");
        expect(trigger.get('[data-testid="mobile-navigation-active-profile"]').text()).toBe("meh");
    });

    it("lists every profile and marks the active one", async () => {
        await openMenu();

        const [first, second] = profileStore.profiles;

        expect(bodyQuery("mobile-navigation-profile-dropdown")).not.toBeNull();
        expect(bodyQuery(`mobile-navigation-profile-option-${first.id}`)?.textContent).toContain("meh");
        expect(bodyQuery(`mobile-navigation-profile-option-${second.id}`)?.textContent).toContain("Weekend Household");
        expect(document.body.querySelectorAll('[data-testid="mobile-navigation-profile-active-indicator"]')).toHaveLength(1);
    });

    it("switches the active profile and closes the menu", async () => {
        await openMenu();

        const second = profileStore.profiles[1];

        bodyQuery(`mobile-navigation-profile-option-${second.id}`)!.click();
        await flushPromises();

        expect(profileStore.activeProfileId).toBe(second.id);
        expect(bodyQuery("mobile-navigation-profile-dropdown")).toBeNull();
        expect(wrapper.get('[data-testid="mobile-navigation-active-profile"]').text()).toBe("Weekend Household");
    });

    it("opens the active profile and closes the menu", async () => {
        await openMenu();

        bodyQuery("mobile-navigation-profile-view")!.click();
        await flushPromises();

        expect(router.currentRoute.value.path).toBe("/profile");
        expect(bodyQuery("mobile-navigation-profile-dropdown")).toBeNull();
    });
});
