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

import {
  Alert,
  AlertDescription,
} from '@/components/ui/alert'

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

// Start when the dialog opens.
watch(
  () => props.open,
  (isOpen) => {
    if (!isOpen) {
      stop()
      return
    }

    void startCamera()
  },
  { flush: 'post' },
)

// Also handle the video element becoming available.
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
  document.addEventListener(
    'visibilitychange',
    handleVisibilityChange,
  )
})

onBeforeUnmount(() => {
  document.removeEventListener(
    'visibilitychange',
    handleVisibilityChange,
  )

  stop()
})
</script>

<template>
  <Dialog :open="open" @update:open="emit('update:open', $event)">
    <DialogContent data-testid="barcode-scanner-dialog" class="w-[calc(100%-2rem)] max-w-md gap-4 rounded-2xl">
      <DialogHeader>
        <DialogTitle data-testid="barcode-scanner-title">
          Scan barcode
        </DialogTitle>

        <DialogDescription>
          Position the barcode inside the scanning frame.
        </DialogDescription>
      </DialogHeader>

      <div class="relative aspect-[4/5] w-full overflow-hidden rounded-xl bg-black"
        data-testid="barcode-scanner-viewport">
        <video ref="video" data-testid="barcode-scanner-video" autoplay muted playsinline
          class="h-full w-full object-cover" />

        <div class="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div data-testid="barcode-scanner-target"
            class="h-[35%] w-[80%] rounded-lg border-2 border-white shadow-[0_0_0_999px_rgba(0,0,0,0.45)]" />
        </div>

        <div v-if="isStarting" data-testid="barcode-scanner-loading"
          class="absolute inset-x-0 bottom-4 text-center text-sm text-white">
          Requesting camera access...
        </div>

        <div v-else-if="isScanning" data-testid="barcode-scanner-status"
          class="absolute inset-x-0 bottom-4 text-center text-sm text-white">
          Looking for a barcode...
        </div>
      </div>

      <Alert v-if="error" variant="destructive" data-testid="barcode-scanner-error">
        <AlertDescription>
          {{ error }}
        </AlertDescription>
      </Alert>

      <DialogFooter class="flex-col gap-2 sm:flex-col">
        <Button v-if="error || (!isScanning && !isStarting)" class="w-full" data-testid="barcode-scanner-retry"
          @click="startCamera">
          Try again
        </Button>

        <Button variant="outline" class="w-full" data-testid="barcode-scanner-cancel" @click="closeScanner">
          Cancel
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
