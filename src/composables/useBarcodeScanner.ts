
import { BrowserMultiFormatReader } from '@zxing/browser'
import { onBeforeUnmount, ref } from 'vue'

export function useBarcodeScanner() {
  const isScanning = ref(false)
  const isStarting = ref(false)
  const error = ref<string | null>(null)

  const reader = new BrowserMultiFormatReader()

  let controls: { stop: () => void } | null = null
  let hasDetected = false
  let startId = 0

  async function start(
    videoElement: HTMLVideoElement,
    onDetected: (barcode: string) => void,
  ) {
    if (isScanning.value || isStarting.value) return

    const currentStartId = ++startId

    error.value = null
    hasDetected = false
    isStarting.value = true

    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error(
          'Camera access is unavailable. Make sure you are using HTTPS.',
        )
      }

      const newControls = await reader.decodeFromConstraints(
        {
          audio: false,
          video: {
            facingMode: { ideal: 'environment' },
          },
        },
        videoElement,
        (result) => {
          if (!result || hasDetected || currentStartId !== startId) return

          hasDetected = true

          const barcode = result.getText()

          stop()
          onDetected(barcode)
        },
      )

      // The scanner may have been closed while camera permission was pending.
      if (currentStartId !== startId) {
        newControls.stop()
        return
      }

      controls = newControls
      isScanning.value = true
    } catch (err) {
      if (currentStartId !== startId) return

      const cameraError = err as Error

      switch (cameraError.name) {
        case 'NotAllowedError':
        case 'PermissionDeniedError':
          error.value =
            'Camera permission was denied. Allow camera access in your browser settings.'
          break

        case 'NotFoundError':
          error.value = 'No camera was found on this device.'
          break

        case 'NotReadableError':
          error.value =
            'The camera is already being used by another application.'
          break

        default:
          error.value =
            cameraError.message || 'Unable to access the camera.'
      }
    } finally {
      if (currentStartId === startId) {
        isStarting.value = false
      }
    }
  }

  function stop() {
    // Invalidate any pending camera startup.
    startId++

    controls?.stop()
    controls = null

    isScanning.value = false
    isStarting.value = false
  }

  onBeforeUnmount(stop)

  return {
    isScanning,
    isStarting,
    error,
    start,
    stop,
  }
}
