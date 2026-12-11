<script setup lang="ts">
import { computed, ref } from "vue";
import { AlertCircle, CheckCircle2, Upload } from "lucide-vue-next";
import { useApplyImport } from "@/composables/useApplyImport";
import { useImportFile } from "@/composables/useImportFile";
import type { ConflictChoice, MergeSummary } from "@/lib/dataImportApply";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

// US62
const sectionLabels: Record<keyof MergeSummary, string> = {
  profiles: "Profiles",
  categories: "Categories",
  products: "Pantry products",
  shoppingItems: "Shopping list items",
  recipes: "Recipes",
  collections: "Collections",
};

const input = ref<HTMLInputElement | null>(null);
const { error, validated, selectFile } = useImportFile();
const { overwrite, merge } = useApplyImport();

const mode = ref<"overwrite" | "merge" | null>(null);
const conflict = ref<ConflictChoice>("keep-existing");
const confirmOpen = ref(false);
const imported = ref(false);
const importError = ref("");
const summary = ref<MergeSummary | null>(null);

// US62
const totals = computed(() => {
  const sections = summary.value ? Object.values(summary.value) : [];

  return {
    added: sections.reduce((sum, section) => sum + section.added, 0),
    skipped: sections.reduce((sum, section) => sum + section.skipped, 0),
    updated: sections.reduce((sum, section) => sum + section.updated, 0),
  };
});

async function onChange(event: Event) {
  const target = event.target as HTMLInputElement;

  mode.value = null;
  conflict.value = "keep-existing";
  imported.value = false;
  importError.value = "";
  summary.value = null;
  await selectFile(target.files?.[0]);
  target.value = "";
}

function startImport() {
  if (mode.value === "overwrite") confirmOpen.value = true;
  if (mode.value === "merge") runMerge();
}

// US62 - Merge keeps the current data, so it runs without a confirmation.
function runMerge() {
  if (!validated.value) return;

  summary.value = merge(validated.value, conflict.value);
  validated.value = null;
  mode.value = null;
}

function confirmOverwrite() {
  confirmOpen.value = false;

  if (!validated.value) return;

  const result = overwrite(validated.value);

  if (result.ok) {
    imported.value = true;
    validated.value = null;
    mode.value = null;
  } else {
    importError.value = result.error;
  }
}
</script>

<template>
  <Button variant="outline" data-testid="import-button" @click="input?.click()">
    <Upload class="mr-2 size-4" /> Import data
  </Button>
  <input ref="input" type="file" accept=".json,application/json" class="hidden"
    data-testid="import-file-input" @change="onChange" />

  <Alert v-if="error" variant="destructive" class="basis-full" data-testid="import-error">
    <AlertCircle class="size-4" /><AlertDescription>{{ error }}</AlertDescription>
  </Alert>
  <Alert v-if="importError" variant="destructive" class="basis-full" data-testid="import-failed">
    <AlertCircle class="size-4" /><AlertDescription>{{ importError }}</AlertDescription>
  </Alert>
  <Alert v-if="imported" class="basis-full" data-testid="import-success">
    <CheckCircle2 class="size-4" /><AlertDescription>Your data was imported successfully.</AlertDescription>
  </Alert>
  <!-- US62 -->
  <Alert v-if="summary" class="basis-full" data-testid="import-summary">
    <CheckCircle2 class="size-4" />
    <AlertDescription>
      <p class="font-medium">
        Merge finished: {{ totals.added }} added, {{ totals.skipped }} skipped, {{ totals.updated }} updated.
      </p>
      <ul class="mt-2 space-y-1 text-sm">
        <li v-for="(label, key) in sectionLabels" :key="key" :data-testid="`import-summary-${key}`">
          {{ label }}: {{ summary[key].added }} added, {{ summary[key].skipped }} skipped,
          {{ summary[key].updated }} updated
        </li>
      </ul>
    </AlertDescription>
  </Alert>

  <template v-if="validated">
    <Alert class="basis-full" data-testid="import-valid">
      <CheckCircle2 class="size-4" /><AlertDescription>The file is valid and ready to import.</AlertDescription>
    </Alert>
    <fieldset class="basis-full space-y-2" data-testid="import-mode">
      <legend class="text-sm font-medium">How do you want to import?</legend>
      <label class="flex items-center gap-2 text-sm">
        <input v-model="mode" type="radio" value="overwrite" data-testid="import-mode-overwrite" />
        Overwrite: replace everything in the app with the content of the file
      </label>
      <!-- US62 -->
      <label class="flex items-center gap-2 text-sm">
        <input v-model="mode" type="radio" value="merge" data-testid="import-mode-merge" />
        Merge: add what is new and keep what is already in the app
      </label>
    </fieldset>
    <!-- US62 -->
    <fieldset v-if="mode === 'merge'" class="basis-full space-y-2" data-testid="import-conflict">
      <legend class="text-sm font-medium">If an item is in both the app and the file:</legend>
      <label class="flex items-center gap-2 text-sm">
        <input v-model="conflict" type="radio" value="keep-existing" data-testid="import-conflict-keep-existing" />
        Keep the existing one
      </label>
      <label class="flex items-center gap-2 text-sm">
        <input v-model="conflict" type="radio" value="use-imported" data-testid="import-conflict-use-imported" />
        Use the imported one
      </label>
      <p class="text-xs text-muted-foreground">
        Profiles and recipes are the same item when they have the same id. Categories and collections are matched by
        name, pantry products by name, storage and expiration date, and shopping list items by name and unit.
      </p>
    </fieldset>
    <Button :disabled="!mode" data-testid="import-start" @click="startImport">Import</Button>
  </template>

  <AlertDialog v-model:open="confirmOpen">
    <AlertDialogContent data-testid="import-overwrite-dialog">
      <AlertDialogHeader>
        <AlertDialogTitle>Replace all your data?</AlertDialogTitle>
        <AlertDialogDescription>
          All current data will be replaced by the content of the file. This cannot be undone.
        </AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter>
        <AlertDialogCancel data-testid="import-overwrite-cancel">Cancel</AlertDialogCancel>
        <AlertDialogAction data-testid="import-overwrite-confirm" @click="confirmOverwrite">
          Replace data
        </AlertDialogAction>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
</template>
