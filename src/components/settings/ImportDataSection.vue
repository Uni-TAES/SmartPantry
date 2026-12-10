<script setup lang="ts">
import { ref } from "vue";
import { AlertCircle, CheckCircle2, Upload } from "lucide-vue-next";
import { useApplyImport } from "@/composables/useApplyImport";
import { useImportFile } from "@/composables/useImportFile";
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

const input = ref<HTMLInputElement | null>(null);
const { error, validated, selectFile } = useImportFile();
const { overwrite } = useApplyImport();

const mode = ref<"overwrite" | null>(null);
const confirmOpen = ref(false);
const imported = ref(false);
const importError = ref("");

async function onChange(event: Event) {
  const target = event.target as HTMLInputElement;

  mode.value = null;
  imported.value = false;
  importError.value = "";
  await selectFile(target.files?.[0]);
  target.value = "";
}

function startImport() {
  if (mode.value === "overwrite") confirmOpen.value = true;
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
