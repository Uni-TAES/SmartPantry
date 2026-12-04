
import { recipeSearchFiltersSchema } from '@/schemas/recipe';
import type { Recipe, RecipeSearchFilters } from '@/types/recipe';

import type { RecipeProvider } from '../recipe-provider';
import { createSpoonacularClient } from './spoonacular.client';
import {
  mapSpoonacularRecipe,
  mapSpoonacularRecipeInformation,
} from './spoonacular.mapper';
import {
  spoonacularRecipeInformationSchema,
  spoonacularSearchResponseSchema,
} from './spoonacular.schema';

export function createSpoonacularAdapter(
  apiKey: string,
): RecipeProvider {
  const client = createSpoonacularClient(apiKey);

  return {
    async search(filters: RecipeSearchFilters): Promise<Recipe[]> {
      const validatedFilters = recipeSearchFiltersSchema.parse(filters);

      const params: Record<string, string> = {
        number: String(validatedFilters.number),
        fillIngredients: 'true',
        addRecipeInformation: 'true',
        sort: 'max-used-ingredients',
        // Count staples (sugar, salt, oil...) as missing too, so the card
        // matches the full ingredient list on the recipe page.
        ignorePantry: 'false',
      };

      if (validatedFilters.ingredients.length) {
        params.includeIngredients =
          validatedFilters.ingredients.join(',');
      }

      if (validatedFilters.diets?.length) {
        params.diet = validatedFilters.diets.join(',');
      }

      if (validatedFilters.intolerances?.length) {
        params.intolerances =
          validatedFilters.intolerances.join(',');
      }

      if (validatedFilters.excludeIngredients?.length) {
        params.excludeIngredients =
          validatedFilters.excludeIngredients.join(',');
      }

      const response = await client.get<unknown>(
        '/recipes/complexSearch',
        params,
      );

      const parsedResponse =
        spoonacularSearchResponseSchema.parse(response);

      return parsedResponse.results.map(mapSpoonacularRecipe);
    },

    async getById(id: string): Promise<Recipe> {
      const response = await client.get<unknown>(
        `/recipes/${encodeURIComponent(id)}/information`,
        {},
      );

      return mapSpoonacularRecipeInformation(
        spoonacularRecipeInformationSchema.parse(response),
      );
    },
  };
}
