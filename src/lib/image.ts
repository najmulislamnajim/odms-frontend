// Photo helpers for uploads: phones take 4-12 MB photos, so they are shrunk in the browser first.

export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"]
/** Largest file the backend takes, checked again after shrinking. */
export const IMAGE_MAX_BYTES = 5 * 1024 * 1024

/**
 * Returns a JPEG no wider or taller than `maxSide`, with the photo's own rotation applied.
 * A small image that is already a JPEG is sent as it is.
 */
export async function shrinkImage(file: File, maxSide = 1600, quality = 0.85): Promise<Blob> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" })
  try {
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height))
    if (scale === 1 && file.type === "image/jpeg" && file.size <= 1024 * 1024) return file
    const canvas = document.createElement("canvas")
    canvas.width = Math.round(bitmap.width * scale)
    canvas.height = Math.round(bitmap.height * scale)
    const ctx = canvas.getContext("2d")
    if (!ctx) return file
    // A transparent PNG gets a white background instead of black.
    ctx.fillStyle = "#ffffff"
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Could not read the photo"))), "image/jpeg", quality)
    )
  } finally {
    bitmap.close()
  }
}
