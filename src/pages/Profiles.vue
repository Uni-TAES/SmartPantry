<script setup lang="ts">
import { useProfileStore } from "../stores/profile";

const profileStore = useProfileStore();
</script>

<template>
    <main>
        <h1>Household profiles</h1>

        <ul>
            <li v-for="profile in profileStore.profiles" :key="profile.id">
                <strong>{{ profile.name }}</strong>
                <span v-if="profile.id === profileStore.activeProfileId">
                    (Active)
                </span>

                <p>
                    {{ profile.servingCount }} servings ·
                    {{ profile.dietaryLifestyle }}
                </p>

                <button v-if="profile.id !== profileStore.activeProfileId" type="button"
                    @click="profileStore.setActiveProfile(profile.id)">
                    Set as active
                </button>

                <RouterLink :to="{ name: 'edit-profile', params: { id: profile.id } }">
                    Edit
                </RouterLink>
            </li>
        </ul>

        <RouterLink to="/profiles/new">New profile</RouterLink>
        <RouterLink to="/profile">Back to profile</RouterLink>
    </main>
</template>

<style scoped>
main {
    max-width: 32rem;
    margin: 0 auto;
    padding: 1rem;
}

ul {
    padding: 0;
    list-style: none;
}

button,
a {
    display: inline-block;
    min-height: 44px;
}
</style>