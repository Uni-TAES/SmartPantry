/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_OPEN_FOOD_FACTS_API_URL: string
  readonly VITE_SPOONACULAR_API_KEY: string;

}

interface ImportMeta {
  readonly env: ImportMetaEnv
}