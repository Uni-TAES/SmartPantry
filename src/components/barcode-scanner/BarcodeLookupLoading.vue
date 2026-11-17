<script
  setup
  lang="ts"
>
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog'

defineProps<{
  open: boolean
}>()
</script>

<template>
  <Dialog :open="open">
    <DialogContent class="w-[calc(100%-2rem)] sm:max-w-sm" :show-close-button="false" data-testid="product-loading">
      <div class="flex flex-col items-center gap-4 py-4 text-center">
        <span class="size-8 animate-spin rounded-full border-[3px] border-primary border-t-transparent" />

        <div class="space-y-1">
          <DialogTitle>Looking up product</DialogTitle>
          <DialogDescription>
            Retrieving product information from Open Food Facts...
          </DialogDescription>
        </div>
      </div>
    </DialogContent>
  </Dialog>
</template>
