<script
  setup
  lang="ts"
>
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'

import { useBarcodeScanner } from '@/composables/useBarcodeScanner'

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

import { Button } from '@/components/ui/button'

import { Alert, AlertDescription } from '@/components/ui/alert'

const props = defineProps<{
  open: boolean
}>()

const emit = defineEmits<{
  'update:open': [value: boolean]
  detected: [barcode: string]
}>()

const video = ref<HTMLVideoElement | null>(null)

const {
  isScanning,
  isStarting,
  error,
  start,
  stop,
} = useBarcodeScanner()

let wasScanning = false

async function startCamera() {
  await nextTick()

  if (!props.open || !video.value) return

  await start(video.value, (barcode) => {
    emit('detected', barcode)
    closeScanner()
  })
}

function closeScanner() {
  stop()
  emit('update:open', false)
}

function handleVisibilityChange() {
  if (document.hidden) {
    wasScanning = isScanning.value
    stop()
    return
  }

  if (wasScanning && props.open) {
    wasScanning = false
    void startCamera()
  }
}

watch(
  () => props.open,
  (isOpen) => {
    if (isOpen) {
      void startCamera()
    } else {
      stop()
    }
  },
  { flush: 'post' },
)

watch(
  video,
  (element) => {
    if (element && props.open) {
      void startCamera()
    }
  },
  { flush: 'post' },
)

onMounted(() => {
  document.addEventListener('visibilitychange', handleVisibilityChange)
})

onBeforeUnmount(() => {
  document.removeEventListener('visibilitychange', handleVisibilityChange)
  stop()
})
</script>

<template>
  <Dialog :open="open" @update:open="emit('update:open', $event)">
    <DialogContent class="w-[calc(100%-2rem)] max-w-md gap-4 rounded-2xl" data-testid="barcode-scanner-dialog">
      <DialogHeader>
        <DialogTitle data-testid="barcode-scanner-title">
          Scan barcode
        </DialogTitle>

        <DialogDescription>
          Scan a product barcode using your camera or enter it manually.
        </DialogDescription>
      </DialogHeader>

      <!-- Camera preview -->
      <div class="relative h-40 w-full overflow-hidden rounded-xl bg-black" data-testid="barcode-scanner-viewport">
        <video ref="video" autoplay muted playsinline class="h-full w-full object-cover"
          data-testid="barcode-scanner-video" />

        <div v-if="!error" class="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div class="h-20 w-[75%] rounded-lg border-2 border-white shadow-[0_0_0_999px_rgba(0,0,0,0.4)]"
            data-testid="barcode-scanner-target" />
        </div>

        <div v-if="isStarting" class="absolute inset-0 flex items-center justify-center bg-black/50 text-sm text-white"
          data-testid="barcode-scanner-loading">
          Requesting camera access...
        </div>

        <div v-else-if="isScanning" class="absolute inset-x-0 bottom-2 text-center text-xs text-white"
          data-testid="barcode-scanner-status">
          Looking for a barcode...
        </div>
      </div>

      <!-- Camera error -->
      <div v-if="error" class="space-y-2">
        <Alert variant="destructive" data-testid="barcode-scanner-error">
          <AlertDescription>
            {{ error }}
          </AlertDescription>
        </Alert>
      </div>

      <!-- Retry -->
      <Button v-if="!isScanning && !isStarting" class="w-full" variant="outline" data-testid="barcode-scanner-retry"
        @click="startCamera">
        Try again
      </Button>

      <!-- Manual barcode input supplied by the parent -->
      <slot name="manual-entry" />

      <DialogFooter>
        <Button variant="outline" class="w-full" data-testid="barcode-scanner-cancel" @click="closeScanner">
          Cancel
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
