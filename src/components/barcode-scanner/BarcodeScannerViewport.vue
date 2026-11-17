<script
  setup
  lang="ts"
>
import { ref } from 'vue'

import {
  Alert,
  AlertDescription,
} from '@/components/ui/alert'

import { Camera, LoaderCircle } from 'lucide-vue-next'

defineProps<{
  isStarting: boolean
  isScanning: boolean
  error: string | null
}>()

const videoElement = ref<HTMLVideoElement | null>(null)

defineExpose({
  videoElement,
})
</script>

<template>
  <div class="relative aspect-[4/5] w-full overflow-hidden rounded-xl bg-black" data-testid="barcode-scanner-viewport">
    <video ref="videoElement" data-testid="barcode-scanner-video" autoplay muted playsinline
      class="h-full w-full object-cover" />

    <div class="pointer-events-none absolute inset-0 flex items-center justify-center">
      <div data-testid="barcode-scanner-target"
        class="h-[35%] w-[80%] rounded-lg border-2 border-white shadow-[0_0_0_999px_rgba(0,0,0,0.45)]" />
    </div>

    <div v-if="isStarting" class="absolute inset-x-0 bottom-4 flex items-center justify-center gap-2 text-sm text-white"
      data-testid="barcode-scanner-loading">
      <LoaderCircle class="size-4 animate-spin" />
      Requesting camera access...
    </div>

    <div v-else-if="isScanning"
      class="absolute inset-x-0 bottom-4 flex items-center justify-center gap-2 text-sm text-white"
      data-testid="barcode-scanner-status">
      <Camera class="size-4" />
      Looking for a barcode...
    </div>

    <div v-else-if="!error" class="absolute inset-x-0 bottom-4 text-center text-sm text-white">
      Camera is not active.
    </div>
  </div>

  <Alert v-if="error" variant="destructive" data-testid="barcode-scanner-error">
    <AlertDescription>
      {{ error }}
    </AlertDescription>
  </Alert>
</template>
