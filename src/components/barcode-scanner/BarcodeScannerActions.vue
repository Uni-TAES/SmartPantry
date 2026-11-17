<script
  setup
  lang="ts"
>
import { Button } from '@/components/ui/button'

import {
  Image as ImageIcon,
  Keyboard,
  RefreshCw,
} from 'lucide-vue-next'

defineProps<{
  isScanning: boolean
  isStarting: boolean
  hasError: boolean
  canRetry: boolean
}>()

const emit = defineEmits<{
  upload: []
  manual: []
  retry: []
}>()
</script>

<template>
  <div class="grid grid-cols-2 gap-2">
    <Button variant="outline" class="w-full" data-testid="barcode-upload-image" @click="emit('upload')">
      <ImageIcon class="mr-2 size-4" />
      Upload image
    </Button>

    <Button variant="outline" class="w-full" data-testid="barcode-manual-entry" @click="emit('manual')">
      <Keyboard class="mr-2 size-4" />
      Enter barcode
    </Button>

    <Button v-if="canRetry" variant="secondary" class="col-span-2 w-full" data-testid="barcode-scanner-retry"
      :disabled="isStarting" @click="emit('retry')">
      <RefreshCw class="mr-2 size-4" />
      Try again
    </Button>
  </div>
</template>