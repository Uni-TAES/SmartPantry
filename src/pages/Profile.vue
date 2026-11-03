<script setup lang="ts">
import { computed } from "vue";
import { useProfileStore } from "../stores/profile";

const profileStore = useProfileStore();

const activeProfile = computed(() =>
    profileStore.profiles.find(
        (profile) => profile.id === profileStore.activeProfileId,
    ),
);
</script>

<template>
    <main>
        <h1>Profile</h1>

        <template v-if="activeProfile">
            <h2>{{ activeProfile.name }}</h2>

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
            
            <RouterLink :to="{
                name: 'edit-profile',
                params: { id: activeProfile.id },
            }">
                Update Profile
            </RouterLink>
        </template>

        <p v-else role="alert">No active profile found.</p>

        <RouterLink to="/dashboard">Back to dashboard</RouterLink>
    </main>
</template>