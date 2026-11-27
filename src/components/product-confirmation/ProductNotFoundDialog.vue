<script
  setup
  lang="ts"
>
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

import { Button } from '@/components/ui/button'

import { PackageSearch, ScanBarcode, Pencil } from 'lucide-vue-next'

defineProps<{
  open: boolean
}>()

const emit = defineEmits<{
  'update:open': [value: boolean]
  'scan-again': []
  'add-manually': []
}>()
</script>

<template>
  <Dialog :open="open" @update:open="emit('update:open', $event)">
    <DialogContent class="w-[calc(100%-2rem)] max-w-md rounded-2xl" data-testid="product-not-found-dialog">
      <DialogHeader class="items-center text-center">
        <div class="mb-2 flex size-14 items-center justify-center rounded-full bg-muted">
          <PackageSearch class="size-7 text-muted-foreground" />
        </div>

        <DialogTitle>Product not found</DialogTitle>

        <DialogDescription>
          We couldn't find this barcode in Open Food Facts.
          You can try scanning again or add the product manually.
        </DialogDescription>
      </DialogHeader>

      <DialogFooter class="flex-col gap-2 sm:flex-col">
        <Button class="w-full" data-testid="product-not-found-scan-again" @click="emit('scan-again')">
          <ScanBarcode class="mr-2 size-4" />
          Scan again
        </Button>

        <Button class="w-full" variant="outline" data-testid="product-not-found-add-manually"
          @click="emit('add-manually')">
          <Pencil class="mr-2 size-4" />
          Add product manually
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
