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
          unusedIngredients: [],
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

    expect(recipes).toEqual([
      {
        id: "42",
        title: "Tomato rice",
        image: "https://img.spoonacular.com/42.jpg",
        summary: "A quick and easy dish.",
        sourceUrl: "https://example.com/tomato-rice",
        readyInMinutes: 25,
        servings: 2,
        usedIngredients: ["rice"],
        missingIngredients: ["onion"],
        ingredients: [
          { id: 1, name: "rice", amount: undefined, unit: undefined, image: undefined },
          { id: 2, name: "onion", amount: undefined, unit: undefined, image: undefined },
          { id: 3, name: "onion", amount: undefined, unit: undefined, image: undefined },
        ],
      },
    ]);
  });

  it("throws an API error when Spoonacular is unavailable", async () => {
    mockFetch({}, { ok: false, status: 503 });

    await expect(
      createSpoonacularAdapter("test-key").search({ ingredients: ["Rice"], number: 12 }),
    ).rejects.toBeInstanceOf(SpoonacularApiError);
  });
});
