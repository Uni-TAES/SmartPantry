<script setup lang="ts">
import { computed, reactive, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useProfileStore } from "../stores/profile";

const route = useRoute();
const router = useRouter();
const profileStore = useProfileStore();

const errorMessage = ref("");
const successMessage = ref("");
const allergyInput = ref("");
const ingredientInput = ref("");

const profile = computed(() =>
  profileStore.profiles.find((profile) => profile.id === route.params.id),
);

const form = reactive({
  name: "",
  servingCount: 4,
  dietaryLifestyle: "None",
  allergies: [] as string[],
  excludedIngredients: [] as string[],
});

function loadForm() {
  const current = profile.value;

  if (!current) return;

  form.name = current.name;
  form.servingCount = current.servingCount;
  form.dietaryLifestyle = current.dietaryLifestyle;
  form.allergies = [...current.allergies];
  form.excludedIngredients = [...current.excludedIngredients];
  allergyInput.value = "";
  ingredientInput.value = "";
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

function addAllergy() {
  const value = allergyInput.value.trim();

  if (!value) return;

  if (!form.allergies.includes(value)) {
    form.allergies.push(value);
  }

  allergyInput.value = "";
}

function addIngredient() {
  const value = ingredientInput.value.trim();

  if (!value) return;

  if (!form.excludedIngredients.includes(value)) {
    form.excludedIngredients.push(value);
  }

  ingredientInput.value = "";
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
      name: form.name,
      servingCount: form.servingCount,
      dietaryLifestyle: form.dietaryLifestyle,
      allergies: [...form.allergies],
      excludedIngredients: [...form.excludedIngredients],
    });
  } catch (error) {
    errorMessage.value =
      error instanceof Error ? error.message : "Unable to update profile.";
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
        <label for="profileName">Profile name</label>
        <input
          id="profileName"
          v-model="form.name"
          type="text"
          placeholder="e.g. My Household"
        />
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

        <input
          id="allergies"
          v-model="allergyInput"
          type="text"
          placeholder="e.g. Peanuts"
          @keydown.enter.prevent="addAllergy"
        />

        <button type="button" @click="addAllergy">Add Allergy</button>

        <ul>
          <li v-for="(allergy, index) in form.allergies" :key="allergy">
            {{ allergy }}

            <button type="button" @click="form.allergies.splice(index, 1)">
              Remove
            </button>
          </li>
        </ul>
      </div>

      <div>
        <label for="excludedIngredients">Excluded ingredients</label>

        <input
          id="excludedIngredients"
          v-model="ingredientInput"
          type="text"
          placeholder="e.g. Mushrooms"
          @keydown.enter.prevent="addIngredient"
        />

        <button type="button" @click="addIngredient">Add Ingredient</button>

        <ul>
          <li
            v-for="(ingredient, index) in form.excludedIngredients"
            :key="ingredient"
          >
            {{ ingredient }}

            <button
              type="button"
              @click="form.excludedIngredients.splice(index, 1)"
            >
              Remove
            </button>
          </li>
        </ul>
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
form > div {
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
