```vue
<script setup lang="ts">
import { ref } from "vue";
import { useRouter } from "vue-router";
import { useHouseholdStore } from "../stores/household";

const router = useRouter();
const householdStore = useHouseholdStore();

const allergyInput = ref("");
const ingredientInput = ref("");
const isSubmitting = ref(false);

function addAllergy() {
  householdStore.addAllergy(allergyInput.value);
  allergyInput.value = "";
}

function addIngredient() {
  householdStore.addIngredient(ingredientInput.value);
  ingredientInput.value = "";
}

function completeSetup() {
  if (isSubmitting.value) return;

  isSubmitting.value = true;

  try {
    const success = householdStore.completeSetup();

    if (success) {
      router.push("/dashboard");
    }
  } catch (error) {
    console.error("Failed to complete household setup:", error);
  } finally {
    isSubmitting.value = false;
  }
}
</script>

<template>
  <main>
    <h1>Household Profile Setup</h1>

    <form @submit.prevent="completeSetup">
      <section>
        <h2>Household Name</h2>
        <label for="householdName">What should this household be called</label>
        <input
          id="householdName"
          v-model="householdStore.name"
          type="text"
          placeholder="e.g. Holidays"
        />
      </section>
      <section>
        <h2>Typical Serving Count</h2>

        <label for="servingCount">How many people do you cook for?</label>

        <select id="servingCount" v-model="householdStore.servingCount">
          <option value="1">1</option>
          <option value="2">2</option>
          <option value="4">4</option>
          <option value="6">6</option>
        </select>
      </section>

      <section>
        <h2>Dietary Lifestyle</h2>

        <label for="dietaryLifestyle">Select dietary lifestyle:</label>

        <select id="dietaryLifestyle" v-model="householdStore.dietaryLifestyle">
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
          <li
            v-for="(allergy, index) in householdStore.allergies"
            :key="allergy"
          >
            {{ allergy }}

            <button type="button" @click="householdStore.removeAllergy(index)">
              Remove
            </button>
          </li>
        </ul>
        <div>
          <input
            id="noAllergies"
            type="checkbox"
            :checked="householdStore.noAllergies"
            :disabled="householdStore.allergies.length > 0"
            @change="householdStore.setNoAllergies(!householdStore.noAllergies)"
          />

          <label for="noAllergies"> I have no food allergies </label>
        </div>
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
            v-for="(ingredient, index) in householdStore.excludedIngredients"
            :key="ingredient"
          >
            {{ ingredient }}

            <button
              type="button"
              @click="householdStore.removeIngredient(index)"
            >
              Remove
            </button>
          </li>
        </ul>
      </section>

      <p v-if="householdStore.errorMessage" role="alert">
        {{ householdStore.errorMessage }}
      </p>

      <button type="submit" :disabled="isSubmitting">
        {{ isSubmitting ? "Setting up..." : "Complete Household Setup" }}
      </button>
    </form>
  </main>
</template>
```
