<script setup lang="ts">
import { ref } from "vue";
import { AlertCircle, CheckCircle2, Upload } from "lucide-vue-next";
import { useImportFile } from "@/composables/useImportFile";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";

const input = ref<HTMLInputElement | null>(null);
const { error, validated, selectFile } = useImportFile();

async function onChange(event: Event) {
  const target = event.target as HTMLInputElement;

  await selectFile(target.files?.[0]);
  target.value = "";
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
  <Alert v-if="validated" class="basis-full" data-testid="import-valid">
    <CheckCircle2 class="size-4" /><AlertDescription>The file is valid and ready to import.</AlertDescription>
  </Alert>
</template>