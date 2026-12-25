import { showToast } from './toast'

/** Native share sheet on phones, clipboard everywhere else. */
export async function shareText(text: string) {
  if (navigator.share && matchMedia('(pointer: coarse)').matches) {
    // Closing the share sheet rejects, which isn't an error worth showing.
    await navigator.share({ text }).catch(() => undefined)
    return
  }
  try {
    await navigator.clipboard.writeText(text)
    showToast({ title: 'Copied to clipboard' })
  } catch {
    showToast({ title: 'Couldn’t copy', body: 'Your browser blocked clipboard access.' })
  }
}

export function downloadCanvas(canvas: HTMLCanvasElement, filename: string) {
  canvas.toBlob((blob) => {
    if (!blob) return
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = filename
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }, 'image/png')
}
