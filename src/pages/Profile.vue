
<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useProfileStore } from "../stores/profile";

const profileStore = useProfileStore();

const route = useRoute();
const router = useRouter();

const showSuccess = ref(false);
let successTimeout: ReturnType<typeof setTimeout> | undefined;

onMounted(() => {
    if (route.query.updated !== "1") return;

    showSuccess.value = true;

    const query = { ...route.query };
    delete query.updated;

    void router.replace({ path: route.path, query });

    successTimeout = setTimeout(() => {
        showSuccess.value = false;
    }, 3000);
});

onUnmounted(() => {
    if (successTimeout !== undefined) {
        clearTimeout(successTimeout);
    }
});

const activeProfile = computed(() =>
    profileStore.profiles.find(
        (profile) => profile.id === profileStore.activeProfileId,
    ),
);

function deleteActiveProfile() {
    if (!activeProfile.value) return;

    if (profileStore.profiles.length <= 1) {
        window.alert("Cannot delete the last remaining profile.");
        return;
    }

    const confirmed = window.confirm(
        `Are you sure you want to delete "${activeProfile.value.name}"?`
    );

    if (!confirmed) return;

    try {
        profileStore.deleteProfile(activeProfile.value.id);
        void router.push("/profiles");
    } catch (error) {
        window.alert(
            error instanceof Error
                ? error.message
                : "Failed to delete profile."
        );
    }
}
</script>

<template>
    <main>
        <h1>Profile</h1>

        <template v-if="activeProfile">
            <h2>{{ activeProfile.name }}</h2>

            <p v-if="showSuccess" class="success-message" role="status">
                Profile updated successfully.
            </p>

            <dl>
                <dt>Serving count</dt>
                <dd>{{ activeProfile.servingCount }}</dd>

                <dt>Dietary lifestyle</dt>
                <dd>{{ activeProfile.dietaryLifestyle }}</dd>

                <dt>Allergies</dt>
                <dd>
                    {{ activeProfile.allergies.join(", ") || "None" }}
                </dd>

                <dt>Excluded ingredients</dt>
                <dd>
                    {{ activeProfile.excludedIngredients.join(", ") || "None" }}
                </dd>
            </dl>

            <RouterLink
                :to="{
                    name: 'edit-profile',
                    params: { id: activeProfile.id },
                }"
            >
                Update Profile
            </RouterLink>

           
        </template>

        <p v-else role="alert">No active profile found.</p>

        <RouterLink to="/profiles">Manage profiles</RouterLink>
        <RouterLink to="/dashboard">Back to dashboard</RouterLink>

         <button
                type="button"
                class="delete-button"
                @click="deleteActiveProfile"
            >
                Delete Profile
            </button>
    </main>
</template>

<style scoped>
.success-message {
    padding: 0.75rem 1rem;
    border: 1px solid #86efac;
    border-radius: 0.75rem;
    background-color: #dcfce7;
    color: #166534;
}

.delete-button {
    display: block;
    margin-top: 20px;
    padding: 8px 16px;
    border: 1px solid #dc2626;
    border-radius: 8px;
    background-color: #dc2626;
    color: white;
    cursor: pointer;
}

.delete-button:hover {
    background-color: #b91c1c;
}
</style>
