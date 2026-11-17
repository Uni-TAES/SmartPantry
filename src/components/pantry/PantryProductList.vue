<script
  setup
  lang="ts"
>
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'

import { Package, PackagePlus } from 'lucide-vue-next'

import ProductCard from './ProductCard.vue'
import { usePantryStore } from '@/stores/pantry'

type PantryProduct = ReturnType<typeof usePantryStore>['products'][number]

defineProps<{
  products: PantryProduct[]
}>()

const emit = defineEmits<{
  add: []
}>()
</script>

<template>
  <section>
    <div class="mb-4">
      <h2 class="text-lg font-semibold tracking-tight">
        Your Products
      </h2>

      <p class="text-sm text-muted-foreground">
        Products currently stored in your household.
      </p>
    </div>

    <div v-if="products.length" class="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <ProductCard v-for="item in products" :key="item.id" :product="item" />
    </div>

    <Card v-else>
      <CardContent class="flex flex-col items-center px-6 py-12 text-center">
        <div class="mb-4 flex size-14 items-center justify-center rounded-2xl bg-muted">
          <Package class="size-7 text-muted-foreground" />
        </div>

        <h3 class="text-lg font-semibold">
          Your pantry is empty
        </h3>

        <p class="mt-1 max-w-sm text-sm text-muted-foreground">
          Start tracking your household inventory by adding your first product.
        </p>

        <Button class="mt-5" @click="emit('add')">
          <PackagePlus class="mr-2 size-4" />
          Add your first product
        </Button>
      </CardContent>
    </Card>
  </section>
</template>
