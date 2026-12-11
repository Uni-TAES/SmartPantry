import { buildExport } from "@/lib/dataExport";
import { parseImportFile, type ImportedData } from "@/lib/dataImport";

export const profile = {
  id: "p1", name: "Home", servingCount: 2, dietaryLifestyle: "None",
  allergies: [], noAllergies: true, excludedIngredients: [], noExcludedIngredients: true,
  isDefault: true, createdAt: "2026-12-01T10:00:00.000Z", updatedAt: "2026-12-01T10:00:00.000Z",
};

const sources = {
  profiles: [profile],
  activeProfileId: "p1",
  products: [{
    id: "x", name: "Milk", storage: "Fridge", quantity: "1", measurementUnit: "L",
    expirationDate: new Date("2026-12-10"),
  }],
  categories: [{ id: "storage-fridge", name: "Fridge" }],
  shoppingItems: [{ id: "s1", name: "Oat milk", quantity: 2, unit: "cartons", checked: false }],
  recipeBook: {
    recipes: [{ id: "r1", title: "Pesto pasta", ingredients: [{ name: "pasta" }], preparationCount: 1 }],
    collections: [{ id: "c1", name: "Dinners", recipeIds: ["r1"] }],
  },
};

type ExportFile = ReturnType<typeof buildExport>;

export function exportText(edit: (file: ExportFile) => void = () => {}) {
  const file = JSON.parse(JSON.stringify(buildExport(sources))) as ExportFile;
  edit(file);
  return JSON.stringify(file);
}

export function importedData(edit: (file: ExportFile) => void = () => {}): ImportedData {
  const result = parseImportFile(exportText(edit));

  if (!result.ok) throw new Error(result.error);

  return result.data;
}
