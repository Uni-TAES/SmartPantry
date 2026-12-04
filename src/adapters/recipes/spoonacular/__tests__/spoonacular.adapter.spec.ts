import { afterEach, describe, expect, it, vi } from "vitest";
import { createSpoonacularAdapter } from "../spoonacular.adapter";
import { SpoonacularApiError } from "../spoonacular.client";

type FakeResponse = { ok: boolean; status: number; json: () => Promise<unknown> };

function mockFetch(body: unknown, init: { ok?: boolean; status?: number } = {}) {
  const fetchMock = vi.fn<(url: URL) => Promise<FakeResponse>>(async () => ({
    ok: init.ok ?? true,
    status: init.status ?? 200,
    json: async () => body,
  }));

  vi.stubGlobal("fetch", fetchMock);

  return fetchMock;
}

describe("Spoonacular adapter", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("searches with the given ingredients and maps the results", async () => {
    const fetchMock = mockFetch({
      results: [
        {
          id: 42,
          title: "Tomato rice",
          image: "https://img.spoonacular.com/42.jpg",
          summary: "A <b>quick</b> and easy dish.",
          sourceUrl: "https://example.com/tomato-rice",
          readyInMinutes: 25,
          servings: 2,
          usedIngredients: [{ id: 1, name: "rice" }],
          missedIngredients: [
            { id: 2, name: "onion" },
            { id: 3, name: "onion" },
          ],
          unusedIngredients: [{ id: 9, name: "chocolate" }],
        },
      ],
      offset: 0,
      number: 1,
      totalResults: 1,
    });

    const recipes = await createSpoonacularAdapter("test-key").search({
      ingredients: ["Rice", "Tomato"],
      number: 12,
    });

    const url = fetchMock.mock.calls[0]![0];
    expect(url.pathname).toBe("/recipes/complexSearch");
    expect(url.searchParams.get("includeIngredients")).toBe("Rice,Tomato");
    expect(url.searchParams.get("addRecipeInformation")).toBe("true");
    expect(url.searchParams.get("ignorePantry")).toBe("false");

    expect(recipes).toEqual([
      {
        id: "42",
        title: "Tomato rice",
        image: "https://img.spoonacular.com/42.jpg",
        summary: "A quick and easy dish.",
        sourceUrl: "https://example.com/tomato-rice",
        readyInMinutes: 25,
        servings: 2,
        // Spoonacular's pantry match is kept; the repeated "onion" is listed once.
        ingredients: [
          { id: 1, name: "rice", amount: undefined, unit: undefined, image: undefined, inPantry: true },
          { id: 2, name: "onion", amount: undefined, unit: undefined, image: undefined, inPantry: false },
        ],
      },
    ]);
  });

  it("sends the profile diet and restrictions to Spoonacular", async () => {
    const fetchMock = mockFetch({ results: [], offset: 0, number: 0, totalResults: 0 });

    await createSpoonacularAdapter("test-key").search({
      ingredients: ["Rice"],
      diets: ["vegetarian"],
      intolerances: ["Peanut"],
      excludeIngredients: ["Mushroom"],
      number: 12,
    });

    const url = fetchMock.mock.calls[0]![0];
    expect(url.searchParams.get("diet")).toBe("vegetarian");
    expect(url.searchParams.get("intolerances")).toBe("Peanut");
    expect(url.searchParams.get("excludeIngredients")).toBe("Mushroom");
  });

  it("does not send a diet when the profile has none", async () => {
    const fetchMock = mockFetch({ results: [], offset: 0, number: 0, totalResults: 0 });

    await createSpoonacularAdapter("test-key").search({ ingredients: ["Rice"], diets: [], number: 12 });

    expect(fetchMock.mock.calls[0]![0].searchParams.has("diet")).toBe(false);
  });

  it("does not add unused pantry products to the recipe ingredients", async () => {
    mockFetch({
      results: [
        {
          id: 1,
          title: "Rice",
          usedIngredients: [{ id: 1, name: "rice" }],
          missedIngredients: [],
          unusedIngredients: [{ id: 9, name: "chocolate" }],
        },
      ],
      offset: 0,
      number: 1,
      totalResults: 1,
    });

    const [result] = await createSpoonacularAdapter("test-key").search({
      ingredients: ["Rice", "Chocolate"],
      number: 12,
    });

    expect(result!.ingredients.map((ingredient) => ingredient.name)).toEqual(["rice"]);
  });

  it("loads a recipe with all its ingredients by id", async () => {
    const fetchMock = mockFetch({
      id: 42,
      title: "Tomato rice",
      image: "https://img.spoonacular.com/42.jpg",
      summary: "<p>Tasty</p>",
      sourceUrl: "https://example.com/tomato-rice",
      readyInMinutes: 25,
      servings: 2,
      extendedIngredients: [
        { id: 1, name: "rice", amount: 200, unit: "g", image: "rice.jpg" },
        { id: 2, name: "salt", amount: 1, unit: "tsp", image: null },
        { id: -1, name: "other things needed", amount: 4, unit: "servings", image: null },
        { id: -1, name: "other things needed", amount: 4, unit: "servings", image: null },
      ],
    });

    const result = await createSpoonacularAdapter("test-key").getById("42");

    expect(fetchMock.mock.calls[0]![0].pathname).toBe("/recipes/42/information");
    expect(result).toMatchObject({
      id: "42",
      title: "Tomato rice",
      summary: "Tasty",
      sourceUrl: "https://example.com/tomato-rice",
      ingredients: [
        { id: 1, name: "rice", amount: 200, unit: "g", image: "rice.jpg" },
        { id: 2, name: "salt", amount: 1, unit: "tsp", image: undefined },
      ],
    });
    // Lines Spoonacular could not recognise (id -1) are not ingredients.
    expect(result.ingredients).toHaveLength(2);
  });

  it("maps analyzed instructions and associates ingredients with each step", async () => {
    mockFetch({
      id: 42,
      title: "Tomato rice",
      extendedIngredients: [
        { id: 1, name: "rice", amount: 200, unit: "g" },
        { id: 2, name: "tomato", amount: 2, unit: "pcs" },
      ],
      analyzedInstructions: [{
        steps: [
          { number: 1, step: "Rinse the rice.", ingredients: [{ id: 1, name: "rice" }] },
          { number: 2, step: "Add the tomatoes.", ingredients: [{ id: 1 }, { id: 2, name: "tomato" }] },
        ],
      }],
    });

    const result = await createSpoonacularAdapter("test-key").getById("42");

    expect(result.steps).toEqual([
      { number: 1, instruction: "Rinse the rice.", ingredients: [{ id: 1, name: "rice", amount: undefined, unit: undefined }] },
      {
        number: 2, instruction: "Add the tomatoes.", ingredients: [
          { id: 1, name: "rice", amount: undefined, unit: undefined },
          { id: 2, name: "tomato", amount: undefined, unit: undefined },
        ]
      },
    ]);
  });

  it("returns an empty steps list when Spoonacular has no analyzed instructions", async () => {
    mockFetch({ id: 42, title: "Tomato rice", extendedIngredients: [] });

    const result = await createSpoonacularAdapter("test-key").getById("42");

    expect(result.steps).toEqual([]);
  });

  it("throws an API error when Spoonacular is unavailable", async () => {
    mockFetch({}, { ok: false, status: 503 });

    await expect(
      createSpoonacularAdapter("test-key").search({ ingredients: ["Rice"], number: 12 }),
    ).rejects.toBeInstanceOf(SpoonacularApiError);
  });
});
