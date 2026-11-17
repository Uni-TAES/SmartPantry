
import { defineComponent } from 'vue'
import { mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { BrowserMultiFormatReader } from '@zxing/browser'

import { useBarcodeScanner } from '../useBarcodeScanner'

const mocks = vi.hoisted(() => ({
  decodeFromConstraints: vi.fn(),
  stop: vi.fn(),
}))

vi.mock('@zxing/browser', () => ({
  BrowserMultiFormatReader: class {
    decodeFromConstraints = mocks.decodeFromConstraints
  },
}))

const mockControls = {
  stop: mocks.stop,
}

function createVideoElement() {
  return document.createElement('video')
}

function createResult(text: string) {
  return {
    getText: () => text,
  }
}

function createCameraError(name: string, message = 'Camera error') {
  const error = new Error(message)
  error.name = name
  return error
}

function createDeferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (reason?: unknown) => void

  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })

  return { promise, resolve, reject }
}

function mountScanner() {
  let scanner!: ReturnType<typeof useBarcodeScanner>

  const wrapper = mount(
    defineComponent({
      setup() {
        scanner = useBarcodeScanner()
        return () => null
      },
    }),
  )

  return { scanner, wrapper }
}

describe('useBarcodeScanner', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.stubGlobal('navigator', {
      mediaDevices: {
        getUserMedia: vi.fn(),
      },
    })

    mocks.decodeFromConstraints.mockResolvedValue(mockControls)
  })

  describe('initial state', () => {
    it('initializes with the correct default values', () => {
      const { scanner } = mountScanner()

      expect(scanner.isScanning.value).toBe(false)
      expect(scanner.isStarting.value).toBe(false)
      expect(scanner.error.value).toBeNull()
    })
  })

  describe('camera initialization', () => {
    it('starts the camera successfully', async () => {
      const { scanner } = mountScanner()
      const video = createVideoElement()
      const onDetected = vi.fn()

      await scanner.start(video, onDetected)

      expect(mocks.decodeFromConstraints).toHaveBeenCalledWith(
        {
          audio: false,
          video: {
            facingMode: { ideal: 'environment' },
          },
        },
        video,
        expect.any(Function),
      )

      expect(scanner.isScanning.value).toBe(true)
      expect(scanner.isStarting.value).toBe(false)
      expect(scanner.error.value).toBeNull()
    })

    it('clears previous errors before starting', async () => {
      const { scanner } = mountScanner()

      mocks.decodeFromConstraints.mockRejectedValueOnce(
        createCameraError('NotAllowedError'),
      )

      await scanner.start(createVideoElement(), vi.fn())

      expect(scanner.error.value).not.toBeNull()

      mocks.decodeFromConstraints.mockResolvedValueOnce(mockControls)

      await scanner.start(createVideoElement(), vi.fn())

      expect(scanner.error.value).toBeNull()
      expect(scanner.isScanning.value).toBe(true)
    })

    it('does not start if the camera is already scanning', async () => {
      const { scanner } = mountScanner()

      await scanner.start(createVideoElement(), vi.fn())
      await scanner.start(createVideoElement(), vi.fn())

      expect(mocks.decodeFromConstraints).toHaveBeenCalledTimes(1)
    })

    it('does not start if camera initialization is already in progress', async () => {
      const { scanner } = mountScanner()
      const deferred = createDeferred<typeof mockControls>()

      mocks.decodeFromConstraints.mockReturnValueOnce(deferred.promise)

      const firstStart = scanner.start(createVideoElement(), vi.fn())
      const secondStart = scanner.start(createVideoElement(), vi.fn())

      expect(scanner.isStarting.value).toBe(true)
      expect(mocks.decodeFromConstraints).toHaveBeenCalledTimes(1)

      deferred.resolve(mockControls)

      await Promise.all([firstStart, secondStart])

      expect(scanner.isScanning.value).toBe(true)
    })

    it('handles unavailable camera APIs', async () => {
      vi.stubGlobal('navigator', {})

      const { scanner } = mountScanner()

      await scanner.start(createVideoElement(), vi.fn())

      expect(scanner.error.value).toBe(
        'Camera access is unavailable. Make sure you are using HTTPS.',
      )
      expect(scanner.isScanning.value).toBe(false)
      expect(mocks.decodeFromConstraints).not.toHaveBeenCalled()
    })
  })

  describe('camera errors', () => {
    it('handles denied camera permissions', async () => {
      const { scanner } = mountScanner()

      mocks.decodeFromConstraints.mockRejectedValueOnce(
        createCameraError('NotAllowedError'),
      )

      await scanner.start(createVideoElement(), vi.fn())

      expect(scanner.error.value).toBe(
        'Camera permission was denied. Allow camera access in your browser settings.',
      )
      expect(scanner.isScanning.value).toBe(false)
      expect(scanner.isStarting.value).toBe(false)
    })

    it('handles legacy permission denied errors', async () => {
      const { scanner } = mountScanner()

      mocks.decodeFromConstraints.mockRejectedValueOnce(
        createCameraError('PermissionDeniedError'),
      )

      await scanner.start(createVideoElement(), vi.fn())

      expect(scanner.error.value).toContain('Camera permission was denied')
    })

    it('handles missing cameras', async () => {
      const { scanner } = mountScanner()

      mocks.decodeFromConstraints.mockRejectedValueOnce(
        createCameraError('NotFoundError'),
      )

      await scanner.start(createVideoElement(), vi.fn())

      expect(scanner.error.value).toBe(
        'No camera was found on this device.',
      )
    })

    it('handles cameras already being used', async () => {
      const { scanner } = mountScanner()

      mocks.decodeFromConstraints.mockRejectedValueOnce(
        createCameraError('NotReadableError'),
      )

      await scanner.start(createVideoElement(), vi.fn())

      expect(scanner.error.value).toBe(
        'The camera is already being used by another application.',
      )
    })

    it('handles unexpected camera errors', async () => {
      const { scanner } = mountScanner()

      mocks.decodeFromConstraints.mockRejectedValueOnce(
        createCameraError('UnknownError', 'Unexpected failure'),
      )

      await scanner.start(createVideoElement(), vi.fn())

      expect(scanner.error.value).toBe('Unexpected failure')
    })

    it('provides a fallback message when the error has no message', async () => {
      const { scanner } = mountScanner()

      mocks.decodeFromConstraints.mockRejectedValueOnce(
        createCameraError('UnknownError', ''),
      )

      await scanner.start(createVideoElement(), vi.fn())

      expect(scanner.error.value).toBe(
        'Unable to access the camera.',
      )
    })
  })

  describe('barcode detection', () => {
    it('emits the detected barcode', async () => {
      const { scanner } = mountScanner()
      const onDetected = vi.fn()

      await scanner.start(createVideoElement(), onDetected)

      const callback = mocks.decodeFromConstraints.mock.calls[0][2]

      callback(createResult('5601234567890'))

      expect(onDetected).toHaveBeenCalledExactlyOnceWith('5601234567890')
      expect(mockControls.stop).toHaveBeenCalledOnce()
      expect(scanner.isScanning.value).toBe(false)
    })

    it('ignores duplicate barcode detections', async () => {
      const { scanner } = mountScanner()
      const onDetected = vi.fn()

      await scanner.start(createVideoElement(), onDetected)

      const callback = mocks.decodeFromConstraints.mock.calls[0][2]

      callback(createResult('5601234567890'))
      callback(createResult('5601234567890'))

      expect(onDetected).toHaveBeenCalledOnce()
    })

    it('ignores empty detection results', async () => {
      const { scanner } = mountScanner()
      const onDetected = vi.fn()

      await scanner.start(createVideoElement(), onDetected)

      const callback = mocks.decodeFromConstraints.mock.calls[0][2]

      callback(null)

      expect(onDetected).not.toHaveBeenCalled()
      expect(scanner.isScanning.value).toBe(true)
    })
  })

  describe('stopping the camera', () => {
    it('stops the camera and resets its state', async () => {
      const { scanner } = mountScanner()

      await scanner.start(createVideoElement(), vi.fn())

      scanner.stop()

      expect(mockControls.stop).toHaveBeenCalledOnce()
      expect(scanner.isScanning.value).toBe(false)
      expect(scanner.isStarting.value).toBe(false)
    })

    it('can safely stop when the camera is not running', () => {
      const { scanner } = mountScanner()

      expect(() => scanner.stop()).not.toThrow()

      expect(scanner.isScanning.value).toBe(false)
      expect(scanner.isStarting.value).toBe(false)
      expect(mockControls.stop).not.toHaveBeenCalled()
    })

    it('invalidates callbacks after stopping', async () => {
      const { scanner } = mountScanner()
      const onDetected = vi.fn()

      await scanner.start(createVideoElement(), onDetected)

      const callback = mocks.decodeFromConstraints.mock.calls[0][2]

      scanner.stop()

      callback(createResult('5601234567890'))

      expect(onDetected).not.toHaveBeenCalled()
    })

    it('stops the camera when the composable is unmounted', async () => {
      const { scanner, wrapper } = mountScanner()

      await scanner.start(createVideoElement(), vi.fn())

      wrapper.unmount()

      expect(mockControls.stop).toHaveBeenCalledOnce()
      expect(scanner.isScanning.value).toBe(false)
    })

    it('stops a camera that initializes after stop was called', async () => {
      const { scanner } = mountScanner()
      const deferred = createDeferred<typeof mockControls>()

      mocks.decodeFromConstraints.mockReturnValueOnce(deferred.promise)

      const startPromise = scanner.start(createVideoElement(), vi.fn())

      scanner.stop()

      deferred.resolve(mockControls)

      await startPromise

      expect(mockControls.stop).toHaveBeenCalledOnce()
      expect(scanner.isScanning.value).toBe(false)
    })

    it('ignores errors from an outdated camera initialization', async () => {
      const { scanner } = mountScanner()
      const deferred = createDeferred<typeof mockControls>()

      mocks.decodeFromConstraints.mockReturnValueOnce(deferred.promise)

      const startPromise = scanner.start(createVideoElement(), vi.fn())

      scanner.stop()

      deferred.reject(createCameraError('NotAllowedError'))

      await startPromise

      expect(scanner.error.value).toBeNull()
      expect(scanner.isScanning.value).toBe(false)
    })
  })
})
