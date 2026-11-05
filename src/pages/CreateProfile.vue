<script setup lang="ts">
import { reactive, ref } from "vue";
import { useRouter } from "vue-router";
import { useProfileStore } from "../stores/profile";

const router = useRouter();
const profileStore = useProfileStore();

const errorMessage = ref("");

const form = reactive({
    name: "",
    servingCount: 4,
    dietaryLifestyle: "None",
    allergiesText: "",
    excludedIngredientsText: "",
    setAsActive: true,
});

function parseList(value: string): string[] {
    return value
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean);
}

function saveProfile() {
    errorMessage.value = "";

    const name = form.name.trim();

    if (!name) {
        errorMessage.value = "Profile name is required.";
        return;
    }

    try {
        const created = profileStore.createProfile({
            name,
            servingCount: form.servingCount,
            dietaryLifestyle: form.dietaryLifestyle,
            allergies: parseList(form.allergiesText),
            excludedIngredients: parseList(form.excludedIngredientsText),
            isDefault: false,
        });

        if (form.setAsActive) {
            profileStore.setActiveProfile(created.id);
        }
    } catch (error) {
        errorMessage.value =
            error instanceof Error
                ? error.message
                : "Unable to create profile.";
        return;
    }

    router.push("/profiles");
}
</script>

<template>
    <main>
        <h1>New Profile</h1>

        <form @submit.prevent="saveProfile">
            <div>
                <label for="name">Profile name</label>
                <input id="name" v-model="form.name" type="text" />
            </div>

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

            <div>
                <label for="setAsActive">
                    <input id="setAsActive" v-model="form.setAsActive" type="checkbox" />
                    Set as active profile
                </label>
            </div>

            <p v-if="errorMessage" role="alert">{{ errorMessage }}</p>

            <button type="submit">Create profile</button>
            <RouterLink to="/profiles">Cancel</RouterLink>
        </form>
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

input[type="text"],
select,
button {
    box-sizing: border-box;
    width: 100%;
    min-height: 44px;
    font: inherit;
}
</style>