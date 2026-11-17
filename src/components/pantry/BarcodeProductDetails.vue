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

defineProps<{
  error: string | null
}>()

const open = defineModel<boolean>('open', { required: true })
const storage = defineModel<string>('storage', { required: true })
const quantity = defineModel<string>('quantity', { required: true })
const measurementUnit = defineModel<string>('measurementUnit', { required: true })

const emit = defineEmits<{
  submit: []
  cancel: []
}>()
</script>

<template>
  <Dialog v-model:open="open">
    <DialogContent class="w-[calc(100%-2rem)] sm:max-w-md" data-testid="barcode-product-details">
      <DialogHeader>
        <DialogTitle>Add to your pantry</DialogTitle>
        <DialogDescription>
          Specify where you want to store this product and how much you have.
        </DialogDescription>
      </DialogHeader>

      <form class="space-y-5" @submit.prevent="emit('submit')">
        <div class="space-y-2">
          <label for="barcode-storage" class="text-sm font-medium">
            Storage location
          </label>

          <input id="barcode-storage" v-model="storage" required placeholder="e.g. Pantry, Fridge, Freezer"
            class="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none transition-colors placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
            data-testid="barcode-storage" />
        </div>

        <div class="grid grid-cols-2 gap-3">
          <div class="min-w-0 space-y-2">
            <label for="barcode-quantity" class="text-sm font-medium">
              Quantity
            </label>

            <input id="barcode-quantity" v-model="quantity" required min="0" step="any" type="number"
              class="flex h-10 w-full min-w-0 rounded-md border border-input bg-background px-3 py-2 text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring"
              data-testid="barcode-quantity" />
          </div>

          <div class="min-w-0 space-y-2">
            <label for="barcode-unit" class="text-sm font-medium">
              Measurement unit
            </label>

            <input id="barcode-unit" v-model="measurementUnit" required placeholder="e.g. g, ml, units"
              class="flex h-10 w-full min-w-0 rounded-md border border-input bg-background px-3 py-2 text-sm outline-none transition-colors placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
              data-testid="barcode-unit" />
          </div>
        </div>

        <div v-if="error"
          class="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive"
          role="alert">
          {{ error }}
        </div>

        <DialogFooter class="flex-col-reverse gap-2 sm:flex-row">
          <Button type="button" variant="outline" class="w-full sm:w-auto" @click="emit('cancel')">
            Cancel
          </Button>

          <Button type="submit" class="w-full sm:flex-1" data-testid="confirm-add-barcode-product">
            Add to pantry
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
</template>
