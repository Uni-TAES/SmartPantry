<script
  setup
  lang="ts"
>
import { ref, useId } from "vue";
import { Plus, X } from "lucide-vue-next";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const props = defineProps<{
  label: string;
  placeholder: string;
  noneLabel: string;
  modelValue: string[];
  noItems: boolean;
  testId: string
}>();

const emit = defineEmits<{
  "update:modelValue": [value: string[]];
  "update:noItems": [value: boolean];
}>();

const input = ref("");
const checkboxId = useId();

function addItem() {
  if (props.noItems) return;

  const value = input.value.trim();

  if (!value || props.modelValue.includes(value)) return;

  emit("update:modelValue", [...props.modelValue, value]);
  input.value = "";
}

function removeItem(index: number) {
  emit(
    "update:modelValue",
    props.modelValue.filter((_, itemIndex) => itemIndex !== index),
  );
}

function toggleNoItems(value: boolean | "indeterminate") {
  const checked = value === true;

  emit("update:noItems", checked);

  if (checked) {
    emit("update:modelValue", []);
    input.value = "";
  }
}
</script>
<template>
  <div class="space-y-3" :data-testid="`${testId}-section`">
    <div class="space-y-2">
      <Label>{{ label }}</Label>

      <div class="flex gap-2">
        <Input v-model="input" :data-testid="`${testId}-input`" :disabled="noItems" :placeholder="placeholder"
          @keydown.enter.prevent="addItem" />

        <Button type="button" :data-testid="`${testId}-add`" :disabled="noItems || !input.trim()" @click="addItem">
          <Plus class="size-4" />
        </Button>
      </div>
    </div>

    <div v-if="modelValue.length" class="flex flex-wrap gap-2">
      <Badge v-for="(item, index) in modelValue" :key="item" variant="secondary" class="gap-1 pr-1"
        :data-testid="`${testId}-item-${index}`">
        {{ item }}

        <Button type="button" variant="ghost" size="icon" class="size-5 rounded-full"
          :data-testid="`${testId}-remove-${index}`" :disabled="noItems" @click="removeItem(index)">
          <X class="size-3" />
          <span class="sr-only">Remove {{ item }}</span>
        </Button>
      </Badge>
    </div>

    <div class="flex items-center gap-2">
      <Checkbox :id="checkboxId" :data-testid="`${testId}-none`" :model-value="noItems"
        @update:model-value="toggleNoItems" />

      <Label :for="checkboxId" class="cursor-pointer text-sm font-normal text-muted-foreground">
        {{ noneLabel }}
      </Label>
    </div>
  </div>
</template>