import { z } from "zod";
import { productSchema } from "@/schemas/product";
import { recipeSchema } from "@/schemas/recipe";
import { EXPORT_SCHEMA, EXPORT_VERSION } from "@/lib/dataExport";

const envelopeSchema = z.object({
  schema: z.literal(EXPORT_SCHEMA),
  version: z.number().int().positive(),
  exportedAt: z.string(),
  data: z.unknown(),
});

const profileSchema = z.object({
  id: z.string(),
  name: z.string().trim().min(1),
  servingCount: z.number(),
  dietaryLifestyle: z.string(),
  allergies: z.array(z.string()),
  noAllergies: z.boolean(),
  excludedIngredients: z.array(z.string()),
  noExcludedIngredients: z.boolean(),
  isDefault: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

// JSON turns dates into text, so they are converted back before validating.
const importedProductSchema = productSchema.extend({
  id: z.string(),
  expirationDate: z.preprocess(
    (value) => (typeof value === "string" ? new Date(value) : value),
    z.date().nullable(),
  ),
});

const importedShoppingItemSchema = z.object({
  id: z.string(),
  name: z.string().trim().min(1),
  quantity: z.number().positive().nullable(),
  unit: z.string(),
  checked: z.boolean(),
});

const importedRecipeSchema = recipeSchema.extend({
  preparationCount: z.number().int().min(0),
});

const dataSchema = z
  .object({
    profiles: z.object({
      items: z.array(profileSchema),
      activeProfileId: z.string().nullable(),
    }),
    pantry: z.object({
      products: z.array(importedProductSchema),
      categories: z.array(z.object({ id: z.string(), name: z.string().min(1) })),
    }),
    shoppingList: z.object({ items: z.array(importedShoppingItemSchema) }),
    recipeBook: z.object({
      recipes: z.array(importedRecipeSchema),
      collections: z.array(
        z.object({ id: z.string(), name: z.string().min(1), recipeIds: z.array(z.string()) }),
      ),
    }),
  })
  .superRefine((data, ctx) => {
    const { items, activeProfileId } = data.profiles;

    if (activeProfileId !== null && !items.some((profile) => profile.id === activeProfileId)) {
      ctx.addIssue({
        code: "custom",
        path: ["profiles", "activeProfileId"],
        message: "The active profile is not in the file.",
      });
    }

    const recipeIds = new Set(data.recipeBook.recipes.map((recipe) => recipe.id));

    data.recipeBook.collections.forEach((collection, index) => {
      if (collection.recipeIds.some((id) => !recipeIds.has(id))) {
        ctx.addIssue({
          code: "custom",
          path: ["recipeBook", "collections", index, "recipeIds"],
          message: `Collection "${collection.name}" has a recipe that is not in the file.`,
        });
      }
    });
  });

export type ImportedData = z.infer<typeof dataSchema>;

export type ImportResult =
  | { ok: true; data: ImportedData }
  | { ok: false; error: string };

function fail(error: string): ImportResult {
  return { ok: false, error };
}

function describeIssue(error: z.ZodError) {
  const issue = error.issues[0]!;
  const path = ["data", ...issue.path].join(".");

  return `${path}: ${issue.message}`;
}

export function parseImportFile(text: string): ImportResult {
  let json: unknown;

  try {
    json = JSON.parse(text);
  } catch {
    return fail("The file is not valid JSON.");
  }

  const envelope = envelopeSchema.safeParse(json);

  if (!envelope.success) return fail("This file is not a SmartPantry export.");

  if (envelope.data.version > EXPORT_VERSION) {
    return fail(
      `This file was created by a newer version of SmartPantry (format v${envelope.data.version}).`,
    );
  }

  const data = dataSchema.safeParse(envelope.data.data);

  if (!data.success) return fail(`The file content is not valid. ${describeIssue(data.error)}`);

  return { ok: true, data: data.data };
}