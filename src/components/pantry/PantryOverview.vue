<script
  setup
  lang="ts"
>
import { Card, CardContent } from '@/components/ui/card'
import { Package } from 'lucide-vue-next'

defineProps<{
  productCount: number
}>()
</script>

<template>
  <Card class="mb-6">
    <CardContent class="flex items-center gap-4 p-5">
      <div class="flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
        <Package class="size-6" />
      </div>

      <div>
        <p class="text-2xl font-bold tracking-tight">
          {{ productCount }}
        </p>

        <p class="text-sm text-muted-foreground">
          {{ productCount === 1 ? 'Product' : 'Products' }} in your pantry
        </p>
      </div>
    </CardContent>
  </Card>
</template>
