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

const availableNutrition = computed(() =>
  nutritionItems
    .map(item => ({
      ...item,
      value: getNutriment(item.key),
    }))
    .filter(item => item.value !== undefined),
)

const allergens = computed(() =>
  props.product.allergens
    ?.split(',')
    .map(allergen => allergen.trim())
    .filter(Boolean) ?? [],
)
</script>

<template>
  <Dialog v-model:open="open">
    <DialogContent
      class="flex max-h-[90dvh] w-[calc(100%-2rem)] min-w-0 flex-col gap-0 overflow-hidden p-0 sm:max-w-2xl"
      data-testid="product-confirmation">
      <!-- Header -->
      <DialogHeader class="shrink-0 border-b px-6 py-5">
        <div class="flex flex-wrap items-center gap-2">
          <Badge variant="secondary">
            Barcode result
          </Badge>

          <span class="text-xs text-muted-foreground">
            Review before adding
          </span>
        </div>

        <DialogTitle class="text-xl">
          Is this the correct product?
        </DialogTitle>

        <DialogDescription>
          Check the product information below to make sure it matches the
          item you're scanning.
        </DialogDescription>
      </DialogHeader>

      <!-- Scrollable content -->
      <div class="min-h-0 min-w-0 flex-1 space-y-6 overflow-y-auto overflow-x-hidden px-6 py-5">
        <!-- Product overview -->
        <section class="flex min-w-0 flex-col gap-4 sm:flex-row">
          <div
            class="flex aspect-square w-full shrink-0 items-center justify-center overflow-hidden rounded-xl border bg-muted/50 sm:size-36">
            <img v-if="product.image_url" :src="product.image_url" :alt="product.product_name || 'Product image'"
              class="size-full object-contain p-2" data-testid="product-image" />

            <div v-else class="flex flex-col items-center gap-2 text-muted-foreground">
              <span class="text-3xl">?</span>
              <span class="text-xs">No image available</span>
            </div>
          </div>

          <div class="min-w-0 flex-1 space-y-3">
            <div class="min-w-0 space-y-1">
              <h3 class="break-words text-lg font-semibold leading-snug [overflow-wrap:anywhere]"
                data-testid="product-name">
                {{ product.product_name || 'Unknown product' }}
              </h3>

              <p v-if="product.brands" class="break-words text-sm text-muted-foreground [overflow-wrap:anywhere]"
                data-testid="product-brand">
                {{ product.brands }}
              </p>
            </div>

            <!-- Product properties -->
            <div v-if="product.quantity || product.categories" class="flex min-w-0 flex-wrap items-start gap-2">
              <Badge v-if="product.quantity" variant="secondary"
                class="max-w-full whitespace-normal break-words text-left">
                {{ product.quantity }}
              </Badge>

              <Badge v-if="product.categories" variant="outline"
                class="max-w-full whitespace-normal break-words text-left [overflow-wrap:anywhere]">
                {{ product.categories }}
              </Badge>
            </div>

            <p class="max-w-full break-all rounded-md bg-muted/50 px-3 py-2 font-mono text-xs text-muted-foreground">
              Barcode: {{ product.code || 'Unavailable' }}
            </p>
          </div>
        </section>

        <!-- Allergens -->
        <section v-if="allergens.length" class="min-w-0 space-y-3">
          <div>
            <h4 class="text-sm font-semibold">
              Allergens
            </h4>

            <p class="text-xs text-muted-foreground">
              Allergens listed in the product database
            </p>
          </div>

          <div class="flex flex-wrap gap-2">
            <Badge v-for="allergen in allergens" :key="allergen" variant="destructive"
              class="max-w-full whitespace-normal break-words [overflow-wrap:anywhere]" data-testid="product-allergen">
              {{ allergen }}
            </Badge>
          </div>
        </section>

        <!-- Nutritional information -->
        <section v-if="availableNutrition.length" class="min-w-0 space-y-3">
          <div class="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h4 class="text-sm font-semibold">
                Nutritional information
              </h4>

              <p class="text-xs text-muted-foreground">
                Values per 100g
              </p>
            </div>

            <span class="text-xs text-muted-foreground">
              {{ availableNutrition.length }} values
            </span>
          </div>

          <div class="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <div v-for="item in availableNutrition" :key="item.key" class="min-w-0 rounded-lg border bg-card p-3">
              <p class="break-words text-xs text-muted-foreground">
                {{ item.label }}
              </p>

              <p class="mt-1 break-words text-lg font-semibold tabular-nums">
                {{ formatNutriment(item.value!) }}

                <span class="text-xs font-normal text-muted-foreground">
                  {{ item.unit }}
                </span>
              </p>
            </div>
          </div>
        </section>

        <!-- Ingredients -->
        <section v-if="product.ingredients_text" class="min-w-0 space-y-2">
          <h4 class="text-sm font-semibold">
            Ingredients
          </h4>

          <p class="break-words text-sm leading-relaxed text-muted-foreground [overflow-wrap:anywhere]"
            data-testid="product-ingredients">
            {{ product.ingredients_text }}
          </p>
        </section>

        <!-- No additional information -->
        <p v-if="!allergens.length && !availableNutrition.length && !product.ingredients_text"
          class="rounded-lg border border-dashed p-4 text-center text-sm text-muted-foreground">
          Additional product information is not available.
        </p>
      </div>

      <!-- Confirmation actions -->
      <div class="shrink-0 space-y-3 border-t bg-muted/20 px-6 py-4">
        <p class="text-center text-sm text-muted-foreground">
          Does this match the product in your hand?
        </p>

        <div class="flex flex-col-reverse gap-2 sm:flex-row">
          <Button class="min-w-0 flex-1 whitespace-normal" variant="outline" data-testid="reject-product"
            @click="emit('reject')">
            No, try another
          </Button>

          <Button class="min-w-0 flex-1 whitespace-normal" data-testid="confirm-product" @click="emit('confirm')">
            Yes, add product
          </Button>
        </div>
      </div>
    </DialogContent>
  </Dialog>
</template>
