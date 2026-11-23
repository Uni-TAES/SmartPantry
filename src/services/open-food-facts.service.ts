
export interface OpenFoodFactsProduct {
  code: string
  product_name: string
  brands: string
  quantity: string
  categories: string
  image_url: string
  ingredients_text: string
  allergens: string
  nutriments: {
    energy_kcal_100g?: number
    fat_100g?: number
    saturated_fat_100g?: number
    carbohydrates_100g?: number
    sugars_100g?: number
    proteins_100g?: number
    salt_100g?: number
  }
}

interface OpenFoodFactsResponse {
  status: number
  status_verbose: string
  product?: OpenFoodFactsProduct
}

export interface ProductLookupResult {
  found: boolean
  product: OpenFoodFactsProduct | null
}

const API_URL = import.meta.env.VITE_OPEN_FOOD_FACTS_API_URL

export async function getProductByBarcode(
  barcode: string,
): Promise<ProductLookupResult> {
  if (!barcode.trim()) {
    throw new Error('A barcode is required.')
  }

  const fields = [
    'code',
    'product_name',
    'brands',
    'quantity',
    'categories',
    'image_url',
    'ingredients_text',
    'allergens',
    'nutriments',
  ].join(',')

  const url = `${API_URL.replace(/\/$/, '')}/api/v2/product/${encodeURIComponent(barcode)}.json?fields=${fields}`

  const response = await fetch(url, {
    headers: {
      Accept: 'application/json',
    },
  })

  // A barcode that doesn't exist is a normal lookup result.
  if (response.status === 404) {
    return {
      found: false,
      product: null,
    }
  }

  // Preserve errors for genuine API failures.
  if (!response.ok) {
    throw new Error(
      `Open Food Facts request failed: ${response.status} ${response.statusText}`,
    )
  }

  const data = await response.json() as OpenFoodFactsResponse

  if (data.status !== 1 || !data.product) {
    return {
      found: false,
      product: null,
    }
  }

  return {
    found: true,
    product: data.product,
  }
}
