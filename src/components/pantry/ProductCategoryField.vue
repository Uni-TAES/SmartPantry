<script setup lang="ts">
import { usePantryStore } from "@/stores/pantry";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

defineProps<{
  modelValue: string;
  newCategoryName: string;
  error: string;
  legacyStorage?: string;
}>();

const emit = defineEmits<{
  "update:modelValue": [value: string];
  "update:newCategoryName": [value: string];
  create: [];
}>();
const pantryStore = usePantryStore();
</script>

<template>
  <div class="space-y-2">
    <Label for="product-category">Storage category</Label>
    <select
      id="product-category"
      data-testid="product-category-select"
      :value="modelValue"
      :required="!legacyStorage"
      class="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
      @change="emit('update:modelValue', ($event.target as HTMLSelectElement).value)"
    >
      <option value="" :disabled="!legacyStorage">
        {{ legacyStorage || "Select storage category" }}
      </option>
      <option v-for="category in pantryStore.categories" :key="category.id" :value="category.id">
        {{ category.name }}
      </option>
    </select>

    <Label for="new-category-name">New storage category</Label>
    <div class="flex gap-2">
      <Input
        id="new-category-name"
        data-testid="new-category-input"
        :model-value="newCategoryName"
        :aria-invalid="!!error"
        :aria-describedby="error ? 'category-error' : undefined"
        placeholder="e.g. Cellar"
        @update:model-value="emit('update:newCategoryName', String($event))"
        @keydown.enter.prevent="emit('create')"
      />
      <Button type="button" variant="outline" data-testid="add-category-button" @click="emit('create')">
        Add
      </Button>
    </div>
    <p v-if="error" id="category-error" role="alert" data-testid="category-error" class="text-xs text-destructive">
      {{ error }}
    </p>
  </div>
</template>
