
const SPOONACULAR_BASE_URL = 'https://api.spoonacular.com';

export class SpoonacularApiError extends Error {
  constructor(
    message: string,
    public readonly status?: number,
  ) {
    super(message);
    this.name = 'SpoonacularApiError';
  }
}

export interface SpoonacularClient {
  get<T>(endpoint: string, params: Record<string, string>): Promise<T>;
}

export function createSpoonacularClient(
  apiKey: string,
  fetchFn: typeof fetch = fetch,
): SpoonacularClient {
  if (!apiKey) {
    throw new SpoonacularApiError('Spoonacular API key is missing.');
  }

  return {
    async get<T>(endpoint: string, params: Record<string, string>): Promise<T> {
      const url = new URL(endpoint, SPOONACULAR_BASE_URL);

      url.searchParams.set('apiKey', apiKey);

      for (const [key, value] of Object.entries(params)) {
        url.searchParams.set(key, value);
      }

      let response: Response;

      try {
        response = await fetchFn(url);
      } catch {
        throw new SpoonacularApiError('Unable to connect to Spoonacular.');
      }

      if (!response.ok) {
        throw new SpoonacularApiError(
          `Spoonacular request failed with status ${response.status}.`,
          response.status,
        );
      }

      return response.json() as Promise<T>;
    },
  };
}
