<script
  setup
  lang="ts"
>
import { ref } from 'vue'
import { ScanBarcode } from 'lucide-vue-next'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

const emit = defineEmits<{
  submit: [barcode: string]
}>()

const barcode = ref('')
const error = ref<string | null>(null)

function handleSubmit() {
  const value = barcode.value.trim()

  if (!value) {
    error.value = 'Please enter a barcode.'
    return
  }

  emit('submit', value)
}
</script>

<template>
  <form class="space-y-3 rounded-xl border p-4" data-testid="manual-barcode-input" @submit.prevent="handleSubmit">
    <div class="space-y-1">
      <div class="flex items-center gap-2">
        <ScanBarcode class="size-4 text-muted-foreground" />

        <h3 class="text-sm font-semibold">
          Enter barcode manually
        </h3>
      </div>

      <p class="text-xs text-muted-foreground">
        Type the barcode printed on the product packaging.
      </p>
    </div>

    <div class="space-y-2">
      <Label for="manual-barcode">Barcode</Label>

      <Input id="manual-barcode" v-model="barcode" placeholder="Enter barcode number" autocomplete="off"
        inputmode="numeric" data-testid="manual-barcode-input-field" @update:model-value="error = null" />

      <p v-if="error" class="text-sm text-destructive" data-testid="manual-barcode-error">
        {{ error }}
      </p>
    </div>

    <Button type="submit" class="w-full" data-testid="manual-barcode-submit">
      Find product
    </Button>
  </form>
</template>
