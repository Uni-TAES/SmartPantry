import { beforeEach, describe, expect, it } from "vitest";
import { createPinia, setActivePinia } from "pinia";
import { usePantryStore } from "@/stores/pantry";
import { useImportFile } from "@/composables/useImportFile";

const fileOf = (content: string) => ({ text: async () => content }) as File;

const validFile = JSON.stringify({
  schema: "smartpantry-export", version: 1, exportedAt: "2026-12-04T10:00:00.000Z",
  data: {
    profiles: { items: [], activeProfileId: null },
    pantry: { products: [], categories: [] },
    shoppingList: { items: [] },
    recipeBook: { recipes: [], collections: [] },
  },
});

describe("useImportFile", () => {
  beforeEach(() => setActivePinia(createPinia()));

  it("rejects a file that is not JSON with a clear message", async () => {
    const { error, validated, selectFile } = useImportFile();

    await selectFile(fileOf("not json"));

    expect(error.value).toBe("The file is not valid JSON.");
    expect(validated.value).toBeNull();
  });

  it("keeps the existing data unchanged when validation fails", async () => {
    const pantry = usePantryStore();
    const before = JSON.stringify(pantry.$state);
    const { selectFile } = useImportFile();

    await selectFile(fileOf(JSON.stringify({ hello: "world" })));

    expect(JSON.stringify(pantry.$state)).toBe(before);
  });

  it("lets the user pick another file after an error", async () => {
    const { error, validated, selectFile } = useImportFile();

    await selectFile(fileOf("not json"));
    await selectFile(fileOf(validFile));

    expect(error.value).toBe("");
    expect(validated.value).not.toBeNull();
  });
});