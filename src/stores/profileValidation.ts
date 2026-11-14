
export const ALLOWED_SERVING_COUNTS = [1, 2, 4, 6];
export const ALLOWED_LIFESTYLES = ["None", "Vegetarian", "Vegan"];

export interface ProfileFields {
  servingCount: number;
  dietaryLifestyle: string;
  allergies: string[];
  noAllergies: boolean;
  excludedIngredients: string[];
  noExcludedIngredients: boolean;
}

export function validateProfileFields(fields: ProfileFields): void {

  if (!ALLOWED_SERVING_COUNTS.includes(fields.servingCount)) {
    throw new Error("Invalid serving count.");
  }

  if (!ALLOWED_LIFESTYLES.includes(fields.dietaryLifestyle)) {
    throw new Error("Invalid dietary lifestyle.");
  }

  const validList = (list: string[]) =>
    Array.isArray(list) &&
    list.every(
      (item) => typeof item === "string" && item.trim().length > 0,
    );

  if (!validList(fields.allergies) || !validList(fields.excludedIngredients)) {
    throw new Error("Invalid allergies or excluded ingredients.");
  }

  if (!fields.noAllergies && fields.allergies.length === 0) {
    throw new Error(
      "Please specify your allergies or confirm that you have none.",
    );
  }

  if (
    !fields.noExcludedIngredients &&
    fields.excludedIngredients.length === 0
  ) {
    throw new Error(
      "Please specify excluded ingredients or confirm that you have none.",
    );
  }
}
