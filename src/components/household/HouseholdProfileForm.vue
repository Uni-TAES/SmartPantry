<script
  setup
  lang="ts"
>
import type { HouseholdProfileFormValues } from "@/types/household";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";

import TagInput from "./TagInput.vue";
import type { AcceptableValue } from "reka-ui";

withDefaults(
  defineProps<{
    testId?: string
    title?: string;
    description?: string;
    errorMessage?: string;
    submitLabel?: string;
    showCancel?: boolean;
    submitting?: boolean;
    allowAutoActive?: boolean;
    isActive?: boolean;
  }>(),
  {
    testId: "",
    title: "Household details",
    description: "Manage your household information and food preferences.",
    submitLabel: "Save changes",
    showCancel: true,
    submitting: false,
    allowAutoActive: false,
    isActive: false
  },
);

const form = defineModel<HouseholdProfileFormValues>({
  required: true,
});

const emit = defineEmits<{
  submit: [];
  cancel: [];
  setActive: [value: boolean]
}>();

function setNoAllergies(value: boolean) {

  form.value.noAllergies = value;

  if (value) {
    form.value.allergies = [];
  }
}

function setNoExcludedIngredients(value: boolean) {

  form.value.noExcludedIngredients = value;

  if (value) {
    form.value.excludedIngredients = [];
  }
}

function updateServingCount(value: AcceptableValue) {
  form.value.servingCount = Number(value);
}
</script>

<template>
  <Card :data-testId="testId">
    <CardHeader>
      <CardTitle>{{ title }}</CardTitle>
      <CardDescription>{{ description }}</CardDescription>
    </CardHeader>

    <CardContent>
      <form class="space-y-6" @submit.prevent="
        emit('submit');
      ">
        <div class="space-y-2">
          <Label for="household-name">Profile name</Label>

          <Input id="household-name" v-model="form.name" placeholder="e.g. My Household" required
            data-testId="profile_name_input" />
        </div>

        <div class="grid gap-4 sm:grid-cols-2">
          <div class="space-y-2">
            <Label for="serving-count">Serving count</Label>

            <Select :model-value="String(form.servingCount)" @update:model-value="updateServingCount">
              <SelectTrigger id="serving-count" data-testid="serving-count" class="w-full">
                <SelectValue placeholder="Select serving count" />
              </SelectTrigger>

              <SelectContent>
                <SelectItem value="1" data-testid="serving-count-1">
                  1 person
                </SelectItem>
                <SelectItem value="2" data-testid="serving-count-2">
                  2 people
                </SelectItem>
                <SelectItem value="4" data-testid="serving-count-4">
                  4 people
                </SelectItem>
                <SelectItem value="6" data-testid="serving-count-6">
                  6 people
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div class="space-y-2">
            <Label for="dietary-lifestyle">Dietary lifestyle</Label>

            <Select v-model="form.dietaryLifestyle">
              <SelectTrigger id="dietary-lifestyle" data-testid="dietary-lifestyle" class="w-full">
                <SelectValue placeholder="Select dietary lifestyle" />
              </SelectTrigger>

              <SelectContent>
                <SelectItem value="None" data-testid="dietary-lifestyle-none">
                  None
                </SelectItem>
                <SelectItem value="Vegetarian" data-testid="dietary-lifestyle-vegetarian">
                  Vegetarian
                </SelectItem>
                <SelectItem value="Vegan" data-testid="dietary-lifestyle-vegan">
                  Vegan
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <Separator />

        <TagInput v-model="form.allergies" :no-items="form.noAllergies" label="Allergies" placeholder="e.g. Peanuts"
          none-label="I have no food allergies" @update:no-items="setNoAllergies" test-id="allergies" />
        <Separator />

        <TagInput v-model="form.excludedIngredients" label="Excluded ingredients" placeholder="e.g. Mushrooms"
          none-label="I have no excluded ingredients" :no-items="form.noExcludedIngredients"
          @update:no-items="setNoExcludedIngredients" test-id="ingredients" />

        <p v-if="errorMessage" role="alert" class="text-sm font-medium text-destructive">
          {{ errorMessage }}
        </p>

        <Separator />
        <div v-if="allowAutoActive" class="flex items-center justify-between rounded-lg border p-4">
          <div class="space-y-0.5">
            <Label for="set-active-profile" class="text-sm font-medium">
              Set as active profile
            </Label>

            <p class="text-sm text-muted-foreground">
              Automatically switch to this profile after creation.
            </p>
          </div>

          <Switch id="set-active-profile" data-testid="set-active-profile" :model-value="isActive"
            :disabled="submitting" @update:model-value="emit('setActive', $event)" />
        </div>
        <div class="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button v-if="showCancel" type="button" variant="outline" :disabled="submitting" @click="emit('cancel')">
            Cancel
          </Button>




          <Button type="submit" :disabled="submitting">
            {{ submitting ? "Saving..." : submitLabel }}
          </Button>
        </div>
      </form>
    </CardContent>
  </Card>
</template>
