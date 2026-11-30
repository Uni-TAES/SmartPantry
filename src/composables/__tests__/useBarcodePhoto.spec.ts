
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useBarcodePhoto } from '../useBarcodePhoto'

const { decodeFromImageElement } = vi.hoisted(() => ({
  decodeFromImageElement: vi.fn<() => void>(),
}))

vi.mock('@zxing/browser', () => ({
  BrowserMultiFormatReader: class {
    decodeFromImageElement = decodeFromImageElement
  },
}))

describe('useBarcodePhoto', () => {
  let image: {
    onload: (() => void) | null
    onerror: (() => void) | null
    src: string
  }

  let createObjectURL: ReturnType<typeof vi.fn>
  let revokeObjectURL: ReturnType<typeof vi.fn>

  beforeEach(() => {
    image = {
      onload: null,
      onerror: null,
      src: '',
    }

    createObjectURL = vi.fn<() => void>().mockReturnValue('blob:test-image')
    revokeObjectURL = vi.fn<() => void>()

    vi.stubGlobal('Image', class {
      onload: (() => void) | null = null
      onerror: (() => void) | null = null
      src = ''

      constructor() {
        return image
      }
    })

    vi.stubGlobal('URL', {
      ...URL,
      createObjectURL,
      revokeObjectURL,
    })

    decodeFromImageElement.mockReset()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.clearAllMocks()
  })

  it('decodes a barcode from an image', async () => {
    decodeFromImageElement.mockResolvedValue({
      getText: () => '5601234567890',
    })

    const { decodeBarcodeFromImage } = useBarcodePhoto()
    const file = new File(['image content'], 'barcode.png', {
      type: 'image/png',
    })

    const promise = decodeBarcodeFromImage(file)

    image.onload?.()

    await expect(promise).resolves.toBe('5601234567890')

    expect(createObjectURL).toHaveBeenCalledWith(file)
    expect(decodeFromImageElement).toHaveBeenCalledWith(image)
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:test-image')
  })

  it('throws an error when the image cannot be loaded', async () => {
    const { decodeBarcodeFromImage } = useBarcodePhoto()
    const file = new File(['invalid image'], 'invalid.png', {
      type: 'image/png',
    })

    const promise = decodeBarcodeFromImage(file)

    image.onerror?.()

    await expect(promise).rejects.toThrow(
      'Unable to load the selected image.',
    )

    expect(decodeFromImageElement).not.toHaveBeenCalled()
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:test-image')
  })

  it('revokes the object URL when barcode decoding fails', async () => {
    decodeFromImageElement.mockRejectedValue(new Error('Barcode not found'))

    const { decodeBarcodeFromImage } = useBarcodePhoto()
    const file = new File(['image content'], 'barcode.png', {
      type: 'image/png',
    })

    const promise = decodeBarcodeFromImage(file)

    image.onload?.()

    await expect(promise).rejects.toThrow('Barcode not found')

    expect(revokeObjectURL).toHaveBeenCalledWith('blob:test-image')
  })
})
