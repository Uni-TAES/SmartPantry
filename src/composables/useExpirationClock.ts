import { onMounted, onUnmounted, ref } from "vue";

export const expirationNow = ref<Date | null>(null);

export function useExpirationClock() {
    let interval: ReturnType<typeof setInterval> | undefined;

    function refresh() {
        expirationNow.value = new Date();
    }

    function handleVisibilityChange() {
        if (document.visibilityState === "visible") {
            refresh();
        }
    }

    onMounted(() => {
        refresh();
        interval = setInterval(refresh, 60_000);

        window.addEventListener("focus", refresh);
        document.addEventListener("visibilitychange", handleVisibilityChange);
    });

    onUnmounted(() => {
        if (interval !== undefined) {
            clearInterval(interval);
        }

        window.removeEventListener("focus", refresh);
        document.removeEventListener("visibilitychange", handleVisibilityChange);
        expirationNow.value = null;
    });
}