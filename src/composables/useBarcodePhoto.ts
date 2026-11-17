
import { BrowserMultiFormatReader } from '@zxing/browser'

export function useBarcodePhoto() {
  const reader = new BrowserMultiFormatReader()

  async function decodeBarcode(file: File): Promise<string> {
    if (!file.type.startsWith('image/')) {
      throw new Error('Please select a valid image.')
    }

    const imageUrl = URL.createObjectURL(file)

    try {
      const image = new Image()
      image.src = imageUrl

      await image.decode()

      const result = await reader.decodeFromImageElement(image)

      return result.getText()
    } catch {
      throw new Error(
        'No barcode could be detected in this image. Try another photo or scan the barcode with your camera.',
      )
    } finally {
      URL.revokeObjectURL(imageUrl)
    }
  }

  return {
    decodeBarcode,
  }
}
