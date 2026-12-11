import { ref } from "vue";
import { parseImportFile, type ImportedData } from "@/lib/dataImport";

export function useImportFile() {
  const error = ref("");
  const validated = ref<ImportedData | null>(null);

  async function selectFile(file: File | undefined) {
    error.value = "";
    validated.value = null;

    if (!file) return;

    try {
      const result = parseImportFile(await file.text());

      if (result.ok) validated.value = result.data;
      else error.value = result.error;
    } catch {
      error.value = "The file could not be read.";
    }
  }

  return { error, validated, selectFile };
}