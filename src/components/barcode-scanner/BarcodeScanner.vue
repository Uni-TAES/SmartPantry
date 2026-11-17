<script
  setup
  lang="ts"
>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'

import { useBarcodeScanner } from '@/composables/useBarcodeScanner'
import { useManualBarcodeInput } from '@/composables/useManualBarcodeInput'

import BarcodeScannerViewport from './BarcodeScannerViewport.vue'
import BarcodeScannerActions from './BarcodeScannerActions.vue'
import ManualBarcodeInput from './ManualBarcodeInput.vue'

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

import { Button } from '@/components/ui/button'
import { PackagePlus, X } from 'lucide-vue-next'

type ScannerMode = 'camera' | 'manual'

const props = defineProps<{
  open: boolean
}>()

const emit = defineEmits<{
  'update:open': [value: boolean]
  detected: [barcode: string]
  upload: []
  'manual-product': []
}>()

const mode = ref<ScannerMode>('camera')
const viewport = ref<InstanceType<typeof BarcodeScannerViewport> | null>(null)

const {
  isScanning,
  isStarting,
  error,
  start,
  stop,
} = useBarcodeScanner()

const {
  barcode,
  validationError,
  validate,
  reset,
  clearError,
} = useManualBarcodeInput()

const isManualMode = computed(() => mode.value === 'manual')

async function startCamera() {
  await nextTick()

  if (!props.open || isManualMode.value) return

  const videoElement = viewport.value?.videoElement

  if (!videoElement) return

  await start(videoElement, handleBarcodeDetected)
}

function handleBarcodeDetected(value: string) {
  stop()
  reset()
  mode.value = 'camera'
  emit('detected', value)
  emit('update:open', false)
}

function closeScanner() {
  stop()
  reset()
  mode.value = 'camera'
  emit('update:open', false)
}

function handleManualEntry() {
  stop()
  reset()
  mode.value = 'manual'
}

function handleManualSubmit() {
  const value = validate()

  if (!value) return

  handleBarcodeDetected(value)
}

function handleBackToCamera() {
  reset()
  mode.value = 'camera'
}

function handleUpload() {
  stop()
  reset()
  mode.value = 'camera'
  emit('update:open', false)
  emit('upload')
}

function handleManualProduct() {
  closeScanner()
  emit('manual-product')
}

function handleRetry() {
  if (!canRetry.value) return

  void startCamera()
}

function handleVisibilityChange() {
  if (document.hidden) {
    stop()
    return
  }

  if (props.open && !isManualMode.value) {
    void startCamera()
  }
}
const canRetry = computed(() => {
  return !error.value?.toLowerCase().includes('permission was denied')
})

watch(
  () => props.open,
  (isOpen) => {
    if (!isOpen) {
      stop()
      reset()
      mode.value = 'camera'
      return
    }

    mode.value = 'camera'
    void startCamera()
  },
  { flush: 'post' },
)

watch(
  mode,
  (newMode) => {
    if (newMode === 'manual') {
      stop()
      return
    }

    if (props.open) {
      void startCamera()
    }
  },
  { flush: 'post' },
)

watch(barcode, clearError)

onMounted(() => {
  document.addEventListener('visibilitychange', handleVisibilityChange)

  if (props.open) {
    void startCamera()
  }
})

onBeforeUnmount(() => {
  document.removeEventListener('visibilitychange', handleVisibilityChange)
  stop()
})
</script>

<template>
  <Dialog :open="open" @update:open="value => value ? emit('update:open', true) : closeScanner()">
    <DialogContent data-testid="barcode-scanner-dialog" class="w-[calc(100%-2rem)] max-w-md gap-3 rounded-2xl">
      <DialogHeader>
        <DialogTitle data-testid="barcode-scanner-title">
          {{ isManualMode ? 'Enter barcode manually' : 'Scan barcode' }}
        </DialogTitle>

        <DialogDescription>
          {{
            isManualMode
              ? 'Enter the numbers printed underneath the product barcode.'
              : 'Position the barcode inside the scanning frame.'
          }}
        </DialogDescription>
      </DialogHeader>

      <template v-if="isManualMode">
        <ManualBarcodeInput v-model="barcode" :error="validationError" @submit="handleManualSubmit"
          @back="handleBackToCamera" />
      </template>

      <template v-else>
        <div v-if="error" class="rounded-lg border border-border bg-muted/40 p-3 text-red-700 text-center">
          <p class="text-sm font-medium">
            Camera unavailable
          </p>

          <p class="mt-1 text-sm text-muted-foreground">
            {{ error }}
          </p>
        </div>

        <BarcodeScannerViewport ref="viewport" v-show="!error" :is-starting="isStarting" :is-scanning="isScanning"
          :error="error" />

        <BarcodeScannerActions :is-scanning="isScanning" :is-starting="isStarting" :has-error="!!error"
          :can-retry="!error || canRetry" @upload="handleUpload" @manual="handleManualEntry" @retry="handleRetry" />

        <Button variant="outline" class="w-full" data-testid="add-product-without-barcode" @click="handleManualProduct">
          <PackagePlus class="mr-2 size-4" />
          Add product manually
        </Button>
      </template>

      <DialogFooter>
        <Button variant="outline" class="w-full" data-testid="barcode-scanner-cancel" @click="closeScanner">
          <X class="mr-2 size-4" />
          Cancel
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
