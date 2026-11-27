
import { BrowserMultiFormatReader } from '@zxing/browser'

export function useBarcodePhoto() {
  const reader = new BrowserMultiFormatReader()

  async function decodeBarcodeFromImage(file: File): Promise<string> {
    const imageUrl = URL.createObjectURL(file)
    const image = new Image()

    try {
      await new Promise<void>((resolve, reject) => {
        image.onload = () => resolve()
        image.onerror = () => reject(
          new Error('Unable to load the selected image.'),
        )

        image.src = imageUrl
      })

      const result = await reader.decodeFromImageElement(image)

      return result.getText()
    } finally {
      URL.revokeObjectURL(imageUrl)
    }
  }

  return {
    decodeBarcodeFromImage,
  }
}
