<script setup lang="ts">
import { ref } from "vue";
import { usePantryStore } from "@/stores/pantry";

const pantryStore = usePantryStore();
const selectedProductIds = ref<string[]>([]);
</script>

<template>
    <main class="container mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
        <h1 class="text-3xl font-bold tracking-tight" data-testid="sous-chef-heading">
            AI Sous-Chef
        </h1>

        <fieldset class="mt-6">
            <legend class="text-lg font-semibold">Choose ingredients</legend>

            <p v-if="pantryStore.products.length === 0" class="mt-2 text-muted-foreground">
                Your pantry is empty. Add products to choose ingredients for a recipe.
            </p>

            <ul v-else class="mt-3 space-y-2">
                <li v-for="product in pantryStore.products" :key="product.id">
                    <label class="flex items-center gap-3 rounded-md border p-3">
                        <input v-model="selectedProductIds" type="checkbox" :value="product.id"
                            :data-testid="`sous-chef-ingredient-${product.id}`" />
                        <span>{{ product.name }}</span>
                    </label>
                </li>
            </ul>
        </fieldset>
    </main>
</template>