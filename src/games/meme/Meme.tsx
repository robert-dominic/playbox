import { useEffect, useRef, useState } from 'react'
import { useGame } from '../../platform/context'
import { Button, Segmented } from '../../ui/controls'
import { Icon } from '../../ui/Icon'
import { downloadCanvas } from '../../ui/share'
import { showToast } from '../../ui/toast'
import { TEMPLATES } from './templates'

const MAX_SIDE = 1080
const COLORS = ['#ffffff', '#15171f', '#ffd23f', '#ff5f57', '#35c46f', '#4aa8ff']
const FONTS: Record<string, string> = {
  impact: 'Impact, "Anton", "Haettenschweiler", "Arial Narrow Bold", sans-serif',
  chunky: '"Unbounded Variable", sans-serif',
  clean: '"Onest Variable", sans-serif',
}

interface Style {
  top: string
  bottom: string
  size: number
  color: string
  outline: boolean
  font: string
  align: CanvasTextAlign
  caps: boolean
}

function wrap(ctx: CanvasRenderingContext2D, text: string, width: number): string[] {
  const lines: string[] = []
  for (const paragraph of text.split('\n')) {
    let line = ''
    for (const word of paragraph.split(' ')) {
      const longer = line ? `${line} ${word}` : word
      if (line && ctx.measureText(longer).width > width) {
        lines.push(line)
        line = word
      } else line = longer
    }
    lines.push(line)
  }
  return lines
}

function render(canvas: HTMLCanvasElement, image: HTMLImageElement, style: Style) {
  const scale = Math.min(1, MAX_SIDE / Math.max(image.naturalWidth, image.naturalHeight))
  canvas.width = Math.round(image.naturalWidth * scale)
  canvas.height = Math.round(image.naturalHeight * scale)
  const ctx = canvas.getContext('2d')!
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height)

  const size = (Math.min(canvas.width, canvas.height) * style.size) / 100
  const margin = canvas.width * 0.04
  ctx.font = `${style.font === 'impact' ? 400 : 800} ${size}px ${FONTS[style.font]}`
  ctx.textAlign = style.align
  ctx.textBaseline = 'alphabetic'
  ctx.lineJoin = 'round'
  ctx.lineWidth = size * 0.16
  ctx.strokeStyle = style.color === '#15171f' ? '#ffffff' : '#15171f'
  ctx.fillStyle = style.color
  const x = style.align === 'left' ? margin : style.align === 'right' ? canvas.width - margin : canvas.width / 2
  const put = (text: string, atTop: boolean) => {
    const content = (style.caps ? text.toUpperCase() : text).trim()
    if (!content) return
    const lines = wrap(ctx, content, canvas.width - margin * 2)
    const height = size * 1.12
    const first = atTop ? margin + size * 0.86 : canvas.height - margin - size * 0.12 - (lines.length - 1) * height
    lines.forEach((line, i) => {
      if (style.outline) ctx.strokeText(line, x, first + i * height)
      ctx.fillText(line, x, first + i * height)
    })
  }
  put(style.top, true)
  put(style.bottom, false)
}

export default function Meme() {
  const { finish } = useGame()
  const ref = useRef<HTMLCanvasElement>(null)
  const [source, setSource] = useState(TEMPLATES[0].src)
  const [image, setImage] = useState<HTMLImageElement | null>(null)
  const [style, setStyle] = useState<Style>({ top: 'Just one more game', bottom: 'He said, four hours ago', size: 9, color: COLORS[0], outline: true, font: 'impact', align: 'center', caps: true })
  const change = (patch: Partial<Style>) => setStyle((current) => ({ ...current, ...patch }))

  useEffect(() => {
    let active = true
    const next = new Image()
    next.onload = () => active && setImage(next)
    next.onerror = () => active && showToast({ title: 'Couldn’t open that image', body: 'Try a JPG, PNG or WebP.' })
    next.src = source
    return () => {
      active = false
    }
  }, [source])

  useEffect(() => {
    if (ref.current && image) render(ref.current, image, style)
  }, [image, style])

  // Release the previous upload when it's replaced or the page closes.
  useEffect(() => () => {
    if (source.startsWith('blob:')) URL.revokeObjectURL(source)
  }, [source])

  const save = () => {
    if (!ref.current) return
    downloadCanvas(ref.current, 'playbox-meme.png')
    finish({ outcome: 'done', headline: 'Meme saved', silent: true })
    showToast({ title: 'Meme saved to your downloads' })
  }

  return (
    <div className="game meme">
      <canvas ref={ref} className="meme__canvas" role="img" aria-label={`Meme reading: ${style.top}. ${style.bottom}`} />
      <div className="meme__controls">
        <div className="meme__pictures" role="group" aria-label="Picture">
          {TEMPLATES.map((template) => (
            <button key={template.name} type="button" aria-label={template.name} aria-pressed={source === template.src} onClick={() => setSource(template.src)}><img src={template.src} alt="" /></button>
          ))}
          <label className="meme__upload">
            <Icon name="upload" />
            <span>Upload</span>
            <input type="file" accept="image/*" className="sr-only" onChange={(event) => {
              const file = event.target.files?.[0]
              if (file) setSource(URL.createObjectURL(file))
              event.target.value = ''
            }} />
          </label>
        </div>
        <label className="field"><span>Top text</span><input value={style.top} maxLength={120} onChange={(event) => change({ top: event.target.value })} /></label>
        <label className="field"><span>Bottom text</span><input value={style.bottom} maxLength={120} onChange={(event) => change({ bottom: event.target.value })} /></label>
        <label className="field"><span>Text size</span><input type="range" min="4" max="18" step="0.5" value={style.size} onChange={(event) => change({ size: Number(event.target.value) })} /></label>
        <div className="swatches" role="group" aria-label="Text colour">
          {COLORS.map((color) => <button key={color} type="button" style={{ background: color }} aria-label={color} aria-pressed={style.color === color} onClick={() => change({ color })} />)}
          <label className="swatches__custom"><span className="sr-only">Custom colour</span><input type="color" value={style.color} onChange={(event) => change({ color: event.target.value })} /></label>
        </div>
        <Segmented label="Font" value={style.font} onChange={(font) => change({ font })} options={[{ value: 'impact', label: 'Classic' }, { value: 'chunky', label: 'Chunky' }, { value: 'clean', label: 'Clean' }]} />
        <Segmented label="Alignment" value={style.align} onChange={(align) => change({ align: align as CanvasTextAlign })} options={[{ value: 'left', label: 'Left' }, { value: 'center', label: 'Centre' }, { value: 'right', label: 'Right' }]} />
        <div className="checks">
          <label><input type="checkbox" checked={style.outline} onChange={(event) => change({ outline: event.target.checked })} /> Outline</label>
          <label><input type="checkbox" checked={style.caps} onChange={(event) => change({ caps: event.target.checked })} /> All caps</label>
        </div>
        <Button variant="accent" icon="download" wide onClick={save}>Download meme</Button>
      </div>
    </div>
  )
}
