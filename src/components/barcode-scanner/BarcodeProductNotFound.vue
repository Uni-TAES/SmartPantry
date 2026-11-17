<script
  setup
  lang="ts"
>
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

const open = defineModel<boolean>('open', { required: true })

const emit = defineEmits<{
  scanAgain: []
  upload: []
  addManually: []
}>()
</script>

<template>
  <Dialog v-model:open="open">
    <DialogContent class="w-[calc(100%-2rem)] sm:max-w-md" data-testid="product-not-found">
      <DialogHeader>
        <DialogTitle>Product not found</DialogTitle>

        <DialogDescription>
          We couldn't find this barcode in Open Food Facts. You can try
          another barcode or add the product yourself.
        </DialogDescription>
      </DialogHeader>

      <DialogFooter class="flex-col gap-2 sm:flex-col">
        <Button class="w-full" @click="emit('scanAgain')">
          Scan another barcode
        </Button>

        <Button class="w-full" variant="outline" @click="emit('upload')">
          Upload barcode image
        </Button>

        <Button class="w-full" variant="ghost" @click="emit('addManually')">
          Add product manually
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
