<script setup lang="ts">
import { computed, reactive, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useProfileStore } from "../stores/profile";

const route = useRoute();
const router = useRouter();
const profileStore = useProfileStore();

const errorMessage = ref("");
const successMessage = ref("");

const profile = computed(() =>
    profileStore.profiles.find(
        (profile) => profile.id === route.params.id,
    ),
);

const form = reactive({
    servingCount: 4,
    dietaryLifestyle: "None",
    allergiesText: "",
    excludedIngredientsText: "",
});

function loadForm() {
    const current = profile.value;

    if (!current) return;

    form.servingCount = current.servingCount;
    form.dietaryLifestyle = current.dietaryLifestyle;
    form.allergiesText = current.allergies.join(", ");
    form.excludedIngredientsText = current.excludedIngredients.join(", ");
}

watch(
    () => route.params.id,
    () => {
        loadForm();
        errorMessage.value = "";
        successMessage.value = "";
    },
    { immediate: true },
);

function parseList(value: string): string[] {
    if (!value.trim()) return [];

    return value.split(",").map((item) => item.trim());
}

function saveProfile() {
    errorMessage.value = "";
    successMessage.value = "";

    const current = profile.value;

    if (!current) {
        errorMessage.value = "Profile not found.";
        return;
    }

    try {
        profileStore.updateProfile(current.id, {
            servingCount: form.servingCount,
            dietaryLifestyle: form.dietaryLifestyle,
            allergies: parseList(form.allergiesText),
            excludedIngredients: parseList(form.excludedIngredientsText),
        });
    } catch (error) {
        errorMessage.value =
            error instanceof Error
                ? error.message
                : "Unable to update profile.";
        return;
    }

    router.push({
        path: "/profile",
        query: { updated: "1" },
    });
}
</script>

<template>
    <main>
        <h1>Update Profile</h1>

        <form v-if="profile" @submit.prevent="saveProfile">
            <h2>{{ profile.name }}</h2>

            <div>
                <label for="servingCount">Serving count</label>
                <select id="servingCount" v-model.number="form.servingCount">
                    <option :value="1">1</option>
                    <option :value="2">2</option>
                    <option :value="4">4</option>
                    <option :value="6">6</option>
                </select>
            </div>

            <div>
                <label for="dietaryLifestyle">Dietary lifestyle</label>
                <select id="dietaryLifestyle" v-model="form.dietaryLifestyle">
                    <option value="None">None</option>
                    <option value="Vegetarian">Vegetarian</option>
                    <option value="Vegan">Vegan</option>
                </select>
            </div>

            <div>
                <label for="allergies">Allergies</label>
                <input id="allergies" v-model="form.allergiesText" type="text" aria-describedby="allergies-help" />
                <p id="allergies-help">
                    Separate entries with commas. Leave empty if none.
                </p>
            </div>

            <div>
                <label for="excludedIngredients">Excluded ingredients</label>
                <input id="excludedIngredients" v-model="form.excludedIngredientsText" type="text"
                    aria-describedby="ingredients-help" />
                <p id="ingredients-help">
                    Separate entries with commas. Leave empty if none.
                </p>
            </div>

            <p v-if="errorMessage" role="alert">{{ errorMessage }}</p>
            <p v-if="successMessage" role="status">{{ successMessage }}</p>

            <button type="submit">Save changes</button>
            <RouterLink to="/profile">Cancel</RouterLink>
        </form>

        <template v-else>
            <p role="alert">Profile not found.</p>
            <RouterLink to="/profile">Back to profile</RouterLink>
        </template>
    </main>
</template>

<style scoped>
main {
    max-width: 32rem;
    margin: 0 auto;
    padding: 1rem;
}

form,
form>div {
    display: grid;
    gap: 0.75rem;
}

input,
select,
button {
    box-sizing: border-box;
    width: 100%;
    min-height: 44px;
    font: inherit;
}
</style>