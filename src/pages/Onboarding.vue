<script setup lang="ts">
import { ref } from "vue";
import { useRouter } from "vue-router";

const router = useRouter();

const servingCount = ref("4");
const dietaryLifestyle = ref("None");

const allergies = ref<string[]>([]);
const excludedIngredients = ref<string[]>([]);

const allergyInput = ref("");
const ingredientInput = ref("");
const errorMessage = ref("");

function addAllergy() {
  const value = allergyInput.value.trim();

  if (!value) return;

  if (!allergies.value.includes(value)) {
    allergies.value.push(value);
  }

  allergyInput.value = "";
  errorMessage.value = "";
}

function addIngredient() {
  const value = ingredientInput.value.trim();

  if (!value) return;

  if (!excludedIngredients.value.includes(value)) {
    excludedIngredients.value.push(value);
  }

  ingredientInput.value = "";
}

function completeSetup() {
  if (allergies.value.length === 0) {
    errorMessage.value = "Allergy information is required.";
    return;
  }

  const profile = {
    id: crypto.randomUUID(),
    servingCount: Number(servingCount.value),
    dietaryLifestyle: dietaryLifestyle.value,
    allergies: [...allergies.value],
    excludedIngredients: [...excludedIngredients.value],
    isDefault: true,
    createdAt: new Date().toISOString(),
  };

  localStorage.setItem("householdProfile", JSON.stringify(profile));
  localStorage.setItem("onboardingCompleted", "true");

  router.push("/dashboard");
}
</script>

<template>
  <main>
    <h1>Household Profile Setup</h1>

    <form @submit.prevent="completeSetup">
      <section>
        <h2>Typical Serving Count</h2>

        <label for="servingCount">How many people do you cook for?</label>

        <select id="servingCount" v-model="servingCount">
          <option value="1">1</option>
          <option value="2">2</option>
          <option value="4">4</option>
          <option value="6">6</option>
        </select>
      </section>

      <section>
        <h2>Dietary Lifestyle</h2>

        <label for="dietaryLifestyle">Select dietary lifestyle:</label>

        <select id="dietaryLifestyle" v-model="dietaryLifestyle">
          <option value="None">None</option>
          <option value="Vegetarian">Vegetarian</option>
          <option value="Vegan">Vegan</option>
        </select>
      </section>

      <section>
        <h2>Food Allergies</h2>

        <label for="allergy">Add a food allergy:</label>

        <input
          id="allergy"
          v-model="allergyInput"
          type="text"
          placeholder="e.g. Peanuts"
          @keydown.enter.prevent="addAllergy"
        />

        <button type="button" @click="addAllergy">Add Allergy</button>

        <ul>
          <li v-for="(allergy, index) in allergies" :key="allergy">
            {{ allergy }}
            <button type="button" @click="allergies.splice(index, 1)">
              Remove
            </button>
          </li>
        </ul>
      </section>

      <section>
        <h2>Excluded Ingredients</h2>

        <label for="ingredient">Add an excluded ingredient:</label>

        <input
          id="ingredient"
          v-model="ingredientInput"
          type="text"
          placeholder="e.g. Mushrooms"
          @keydown.enter.prevent="addIngredient"
        />

        <button type="button" @click="addIngredient">Add Ingredient</button>

        <ul>
          <li
            v-for="(ingredient, index) in excludedIngredients"
            :key="ingredient"
          >
            {{ ingredient }}
            <button type="button" @click="excludedIngredients.splice(index, 1)">
              Remove
            </button>
          </li>
        </ul>
      </section>

      <p v-if="errorMessage" role="alert">
        {{ errorMessage }}
      </p>

      <button type="submit">Complete Household Setup</button>
    </form>
  </main>
</template>
