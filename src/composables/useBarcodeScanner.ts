
import { BrowserMultiFormatReader } from '@zxing/browser'
import { onBeforeUnmount, ref } from 'vue'

export function useBarcodeScanner() {
  const isScanning = ref(false)
  const isStarting = ref(false)
  const error = ref<string | null>(null)

  const reader = new BrowserMultiFormatReader()

  let controls: { stop: () => void } | null = null
  let hasDetected = false

  async function start(
    videoElement: HTMLVideoElement,
    onDetected: (barcode: string) => void,
  ) {
    if (isScanning.value || isStarting.value) return

    error.value = null
    hasDetected = false
    isStarting.value = true

    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error(
          'Camera access is unavailable. Make sure you are using HTTPS.',
        )
      }

      controls = await reader.decodeFromConstraints(
        {
          audio: false,
          video: {
            facingMode: { ideal: 'environment' },
          },
        },
        videoElement,
        (result) => {
          if (!result || hasDetected) return

          hasDetected = true

          const barcode = result.getText()

          stop()
          onDetected(barcode)
        },
      )

      isScanning.value = true
    } catch (err) {
      const cameraError = err as Error

      switch (cameraError.name) {
        case 'NotAllowedError':
        case 'PermissionDeniedError':
          error.value = 'Camera permission was denied. Allow camera access in your browser settings.'
          break

        case 'NotFoundError':
          error.value = 'No camera was found on this device.'
          break

        case 'NotReadableError':
          error.value = 'The camera is already being used by another application.'
          break

        default:
          error.value = cameraError.message || 'Unable to access the camera.'
      }
    } finally {
      isStarting.value = false
    }
  }

  function stop() {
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
