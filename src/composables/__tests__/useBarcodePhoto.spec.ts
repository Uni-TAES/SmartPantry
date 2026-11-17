
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { useBarcodePhoto } from '../useBarcodePhoto'

const mocks = vi.hoisted(() => ({
  createObjectURL: vi.fn(),
  revokeObjectURL: vi.fn(),
  imageDecode: vi.fn(),
  decodeFromImageElement: vi.fn(),
}))

vi.mock('@zxing/browser', () => ({
  BrowserMultiFormatReader: class {
    decodeFromImageElement = mocks.decodeFromImageElement
  },
}))

describe('useBarcodePhoto', () => {
  beforeEach(() => {
    vi.clearAllMocks()

    mocks.createObjectURL.mockReturnValue('blob:barcode-image')
    mocks.imageDecode.mockResolvedValue(undefined)
    mocks.decodeFromImageElement.mockResolvedValue({
      getText: () => '12345678',
    })

    vi.stubGlobal('URL', {
      createObjectURL: mocks.createObjectURL,
      revokeObjectURL: mocks.revokeObjectURL,
    })

    vi.stubGlobal(
      'Image',
      class {
        src = ''

        decode = mocks.imageDecode
      },
    )
  })

  describe('decodeBarcode', () => {
    it('decodes a barcode from a valid image', async () => {
      const { decodeBarcode } = useBarcodePhoto()
      const file = new File(['image'], 'barcode.png', {
        type: 'image/png',
      })

      const result = await decodeBarcode(file)

      expect(result).toBe('12345678')
      expect(mocks.createObjectURL).toHaveBeenCalledWith(file)
      expect(mocks.decodeFromImageElement).toHaveBeenCalledOnce()
    })

    it('supports different image formats', async () => {
      const { decodeBarcode } = useBarcodePhoto()
      const file = new File(['image'], 'barcode.jpg', {
        type: 'image/jpeg',
      })

      await expect(decodeBarcode(file)).resolves.toBe('12345678')
    })

    it('rejects files that are not images', async () => {
      const { decodeBarcode } = useBarcodePhoto()
      const file = new File(['document'], 'document.pdf', {
        type: 'application/pdf',
      })

      await expect(decodeBarcode(file)).rejects.toThrow(
        'Please select a valid image.',
      )

      expect(mocks.createObjectURL).not.toHaveBeenCalled()
      expect(mocks.decodeFromImageElement).not.toHaveBeenCalled()
    })

    it('rejects files with an empty MIME type', async () => {
      const { decodeBarcode } = useBarcodePhoto()
      const file = new File(['content'], 'unknown', {
        type: '',
      })

      await expect(decodeBarcode(file)).rejects.toThrow(
        'Please select a valid image.',
      )
    })

    it('passes the loaded image to the barcode reader', async () => {
      const { decodeBarcode } = useBarcodePhoto()
      const file = new File(['image'], 'barcode.png', {
        type: 'image/png',
      })

      await decodeBarcode(file)

      expect(mocks.decodeFromImageElement).toHaveBeenCalledWith(
        expect.objectContaining({
          src: 'blob:barcode-image',
        }),
      )
    })

    it('throws an error when the image cannot be loaded', async () => {
      mocks.imageDecode.mockRejectedValue(new Error('Image load failed'))

      const { decodeBarcode } = useBarcodePhoto()
      const file = new File(['image'], 'barcode.png', {
        type: 'image/png',
      })

      await expect(decodeBarcode(file)).rejects.toThrow(
        'No barcode could be detected in this image. Try another photo or scan the barcode with your camera.',
      )

      expect(mocks.decodeFromImageElement).not.toHaveBeenCalled()
    })

    it('throws an error when no barcode can be detected', async () => {
      mocks.decodeFromImageElement.mockRejectedValue(
        new Error('No barcode found'),
      )

      const { decodeBarcode } = useBarcodePhoto()
      const file = new File(['image'], 'barcode.png', {
        type: 'image/png',
      })

      await expect(decodeBarcode(file)).rejects.toThrow(
        'No barcode could be detected in this image. Try another photo or scan the barcode with your camera.',
      )
    })

    it('revokes the image URL after successful decoding', async () => {
      const { decodeBarcode } = useBarcodePhoto()
      const file = new File(['image'], 'barcode.png', {
        type: 'image/png',
      })

      await decodeBarcode(file)

      expect(mocks.revokeObjectURL).toHaveBeenCalledWith(
        'blob:barcode-image',
      )
    })

    it('revokes the image URL when decoding fails', async () => {
      mocks.decodeFromImageElement.mockRejectedValue(
        new Error('Decoding failed'),
      )

      const { decodeBarcode } = useBarcodePhoto()
      const file = new File(['image'], 'barcode.png', {
        type: 'image/png',
      })

      await expect(decodeBarcode(file)).rejects.toThrow(
        'No barcode could be detected in this image.',
      )

      expect(mocks.revokeObjectURL).toHaveBeenCalledWith(
        'blob:barcode-image',
      )
    })
  })
})
