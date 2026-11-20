import { afterEach, describe, expect, it, vi } from "vitest";
import { computed, defineComponent, nextTick } from "vue";
import { mount, type VueWrapper } from "@vue/test-utils";
import { createPinia, setActivePinia } from "pinia";

import {
    expirationNow,
    useExpirationClock,
} from "../useExpirationClock";
import { getExpirationStatus } from "@/lib/expiration";
import { usePantryStore } from "@/stores/pantry";

describe("Expiration clock", () => {
    let wrapper: VueWrapper | undefined;

    afterEach(() => {
        wrapper?.unmount();
        wrapper = undefined;
        vi.useRealTimers();
    });

    it("updates the status and store after midnight without reloading", async () => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date(2027, 6, 15, 23, 59, 30));
        setActivePinia(createPinia());

        const store = usePantryStore();
        const expiration = new Date(2027, 6, 15);

        store.addProduct({
            name: "Milk",
            storage: "Fridge",
            quantity: "2",
            measurementUnit: "liters",
            expirationDate: expiration,
        });

        const Harness = defineComponent({
            setup() {
                useExpirationClock();

                const status = computed(() =>
                    getExpirationStatus(
                        expiration,
                        expirationNow.value ?? new Date(),
                    ),
                );

                return { status };
            },
            template: "<span>{{ status }}</span>",
        });

        wrapper = mount(Harness);
        await nextTick();

        expect(wrapper.text()).toBe("expiring-soon");
        expect(store.expiringSoon).toHaveLength(1);

        await vi.advanceTimersByTimeAsync(60_000);

        expect(wrapper.text()).toBe("expired");
        expect(store.expiringSoon).toHaveLength(0);

        wrapper.unmount();
        wrapper = undefined;

        expect(vi.getTimerCount()).toBe(0);
        expect(expirationNow.value).toBeNull();
    });
});