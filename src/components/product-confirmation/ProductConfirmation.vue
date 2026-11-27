<script
  setup
  lang="ts"
>
import { computed } from 'vue'

import type { OpenFoodFactsProduct } from '@/services/open-food-facts.service'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

const props = defineProps<{
  product: OpenFoodFactsProduct
}>()

const open = defineModel<boolean>('open', { required: true })

const emit = defineEmits<{
  confirm: []
  reject: []
}>()

const nutritionItems = [
  { label: 'Energy', key: 'energy-kcal_100g', unit: 'kcal' },
  { label: 'Fat', key: 'fat_100g', unit: 'g' },
  { label: 'Saturated fat', key: 'saturated-fat_100g', unit: 'g' },
  { label: 'Carbohydrates', key: 'carbohydrates_100g', unit: 'g' },
  { label: 'Sugars', key: 'sugars_100g', unit: 'g' },
  { label: 'Protein', key: 'proteins_100g', unit: 'g' },
  { label: 'Fibre', key: 'fiber_100g', unit: 'g' },
  { label: 'Salt', key: 'salt_100g', unit: 'g' },
] as const

function getNutriment(key: string): number | undefined {
  const value = props.product.nutriments[
    key as keyof typeof props.product.nutriments
  ]

  return typeof value === 'number' && Number.isFinite(value)
    ? value
    : undefined
}

function formatNutriment(value: number): string {
  return Number.isInteger(value)
    ? value.toString()
    : value.toFixed(1)
}

const availableNutritionItems = computed(() =>
  nutritionItems
    .map((item) => ({
      ...item,
      value: getNutriment(item.key),
    }))
)

const allergens = computed(() =>
  (props.product.allergens ?? '')
    .split(',')
    .map((allergen) => allergen.trim())
    .filter(Boolean),
)

const categories = computed(() =>
  (props.product.categories ?? '')
    .split(',')
    .map((category) => category.trim())
    .filter(Boolean)
    .slice(0, 3),
)
</script>

<template>
  <Dialog v-model:open="open">
    <DialogContent class="max-h-[90dvh] overflow-y-auto sm:max-w-2xl" data-testid="product-confirmation">
      <DialogHeader>
        <DialogTitle>
          Is this the correct product?
        </DialogTitle>

        <DialogDescription>
          We found a product matching your barcode. Check the information
          before adding it to your pantry.
        </DialogDescription>
      </DialogHeader>

      <!-- Product information -->
      <div class="flex flex-col gap-4 sm:flex-row">
        <div class="flex h-40 w-full shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted sm:w-40">
          <img v-if="product.image_url" :src="product.image_url" :alt="product.product_name || 'Product image'"
            class="h-full w-full object-contain" data-testid="product-image" />

          <span v-else class="text-sm text-muted-foreground">
            No image available
          </span>
        </div>

        <div class="min-w-0 flex-1 space-y-2">
          <div>
            <h3 class="text-xl font-semibold" data-testid="product-name">
              {{ product.product_name || 'Unknown product' }}
            </h3>

            <p class="text-sm text-muted-foreground" data-testid="product-brand">
              {{ product.brands || 'Unknown brand' }}
            </p>
          </div>

          <div class="flex flex-wrap gap-2">
            <Badge variant="secondary">
              {{ product.quantity || 'Unknown quantity' }}
            </Badge>

            <Badge v-for="category in categories" :key="category" variant="outline">
              {{ category }}
            </Badge>
          </div>

          <p class="break-all font-mono text-xs text-muted-foreground">
            Barcode: {{ product.code }}
          </p>
        </div>
      </div>

      <!-- Allergens -->
      <section v-if="allergens.length" class="space-y-2">
        <h4 class="text-sm font-semibold">
          Allergens
        </h4>

        <div class="flex flex-wrap gap-2">
          <Badge v-for="allergen in allergens" :key="allergen" variant="destructive" data-testid="product-allergen">
            {{ allergen }}
          </Badge>
        </div>
      </section>

      <!-- Nutritional information -->
      <section class="space-y-3">
        <div>
          <h4 class="text-sm font-semibold">
            Nutritional information
          </h4>

          <p class="text-xs text-muted-foreground">
            Per 100g
          </p>
        </div>

        <div v-if="availableNutritionItems.length" class="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div v-for="item in availableNutritionItems" :key="item.key" class="rounded-lg bg-muted p-3">
            <p class="text-xs text-muted-foreground">
              {{ item.label }}
            </p>

            <p class="mt-1 font-semibold">
              <template v-if="item.value !== undefined">
                {{ formatNutriment(item.value) }}

                <span class="text-xs font-normal text-muted-foreground">
                  {{ item.unit }}
                </span>
              </template>

              <template v-else>
                N/A
              </template>
            </p>
          </div>
        </div>

        <p v-else class="text-sm text-muted-foreground">
          Nutritional information is unavailable.
        </p>
      </section>

      <!-- Ingredients -->
      <section v-if="product.ingredients_text" class="space-y-2">
        <h4 class="text-sm font-semibold">
          Ingredients
        </h4>

        <p class="text-sm leading-relaxed text-muted-foreground" data-testid="product-ingredients">
          {{ product.ingredients_text }}
        </p>
      </section>

      <!-- Confirmation -->
      <div class="space-y-3 border-t pt-5">
        <p class="text-sm font-medium text-center">
          Is this the product you want to add?
        </p>

        <div class="flex flex-col gap-2 sm:flex-row">
          <Button class="flex-1" data-testid="confirm-product" @click="emit('confirm')">
            Confirm product
          </Button>

          <Button class="flex-1" variant="outline" data-testid="reject-product" @click="emit('reject')">
            Scan another barcode
          </Button>
        </div>
      </div>

      <!-- Data attribution -->
      <p class="text-center text-xs text-muted-foreground">
        Product information provided by Open Food Facts.
      </p>
    </DialogContent>
  </Dialog>
</template>
