import { computed } from "vue";
import { useRoute, useRouter } from "vue-router";

export function useNavigation() {
    const route = useRoute();
    const router = useRouter();

    const navigation = computed(() =>
        router
            .getRoutes()
            .filter((item) => item.meta.navigation)
            .sort(
                (a, b) =>
                    a.meta.navigation!.order - b.meta.navigation!.order,
            ),
    );

    const isNavigationHidden = computed(
        () => route.meta.hideMobileNavigation === true,
    );

    function isActive(path: string): boolean {
        const activePath = route.meta.navigationParent ?? route.path;

        return activePath === path;
    }

    return {
        navigation,
        isNavigationHidden,
        isActive,
    };
}