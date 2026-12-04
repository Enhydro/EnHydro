import PropTypes from 'prop-types'
import { createElement as h, useEffect, useRef, useState } from 'react'

const MIN_SCALE = 0.5
const MAX_SCALE = 3

export const viewerShape = PropTypes.shape({
  file: PropTypes.string.isRequired,
  workerSrc: PropTypes.string.isRequired,
  pageNumber: PropTypes.number,
  onPageChange: PropTypes.func,
  scale: PropTypes.number,
  onScaleChange: PropTypes.func,
  options: PropTypes.object
})

function usePdfDocument(file, workerSrc, options) {
  const [state, setState] = useState({ status: 'loading' })
  useEffect(() => {
    let cancelled = false
    let task
    setState({ status: 'loading' })
    const load = async () => {
      const pdfjs = await import('pdfjs-dist')
      if (cancelled) return
      pdfjs.GlobalWorkerOptions.workerSrc = workerSrc
      task = pdfjs.getDocument({ ...options, url: file })
      const document = await task.promise
      if (!cancelled) setState({ status: 'ready', document, pdfjs })
    }
    load().catch(() => {
      if (!cancelled) setState({ status: 'failed' })
    })
    return () => {
      cancelled = true
      task?.destroy()
    }
  }, [file, workerSrc, options])
  return state
}

// A page is fitted to the pane's width, then multiplied by the chosen scale.
function PdfPage({ document, pdfjs, number, scale }) {
  const frame = useRef(null)
  const canvas = useRef(null)
  const layer = useRef(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    let cancelled = false
    let rendering
    let text
    const draw = async () => {
      setFailed(false)
      const page = await document.getPage(number)
      if (cancelled) return
      const natural = page.getViewport({ scale: 1 })
      const width = frame.current.clientWidth || natural.width
      const viewport = page.getViewport({ scale: (width / natural.width) * scale })
      const ratio = globalThis.devicePixelRatio || 1
      const surface = canvas.current
      surface.width = Math.floor(viewport.width * ratio)
      surface.height = Math.floor(viewport.height * ratio)
      surface.style.width = `${viewport.width}px`
      surface.style.height = `${viewport.height}px`
      rendering = page.render({
        canvasContext: surface.getContext('2d'),
        viewport,
        transform: ratio === 1 ? undefined : [ratio, 0, 0, ratio, 0, 0]
      })
      await rendering.promise
      if (cancelled) return
      // Real text over the drawing, for selection and screen readers.
      layer.current.replaceChildren()
      layer.current.style.setProperty('--scale-factor', String(viewport.scale))
      text = new pdfjs.TextLayer({
        textContentSource: await page.getTextContent(),
        container: layer.current,
        viewport
      })
      await text.render()
    }
    draw().catch((error) => {
      if (!cancelled && error?.name !== 'RenderingCancelledException') setFailed(true)
    })
    return () => {
      cancelled = true
      rendering?.cancel()
      text?.cancel()
    }
  }, [document, pdfjs, number, scale])
  return h(
    'div',
    { ref: frame, className: 'ogad-pdf-frame', tabIndex: 0, 'aria-label': `Page ${number}` },
    failed ? h('p', { role: 'alert' }, 'This page could not be drawn.') : null,
    h(
      'div',
      { className: 'ogad-pdf-page' },
      h('canvas', { ref: canvas, 'aria-hidden': true }),
      h('div', { ref: layer, className: 'ogad-pdf-text' })
    )
  )
}
PdfPage.propTypes = {
  document: PropTypes.shape({ getPage: PropTypes.func.isRequired }).isRequired,
  pdfjs: PropTypes.shape({ TextLayer: PropTypes.func.isRequired }).isRequired,
  number: PropTypes.number.isRequired,
  scale: PropTypes.number.isRequired
}

export function PdfViewer({ viewer }) {
  const {
    file,
    workerSrc,
    pageNumber = 1,
    onPageChange,
    scale = 1,
    onScaleChange,
    options
  } = viewer
  const pdf = usePdfDocument(file, workerSrc, options)
  if (pdf.status === 'loading') {
    return h('p', { role: 'status', className: 'ogad-file-note' }, 'Loading PDF…')
  }
  if (pdf.status === 'failed') {
    return h('p', { role: 'alert', className: 'ogad-file-note' }, 'This PDF could not be opened.')
  }
  const pages = pdf.document.numPages
  const current = Math.min(pages, Math.max(1, pageNumber))
  const button = (label, glyph, disabled, onClick) =>
    h(
      'button',
      { type: 'button', className: 'ogad-chip', 'aria-label': label, disabled, onClick },
      glyph
    )
  const zoom = (next) => onScaleChange?.(Math.min(MAX_SCALE, Math.max(MIN_SCALE, next)))
  return h(
    'div',
    { className: 'ogad-pdf' },
    h(
      'div',
      { className: 'ogad-pdf-toolbar', role: 'toolbar', 'aria-label': 'PDF controls' },
      button('Previous page', '‹', current <= 1, () => onPageChange?.(current - 1)),
      h('span', { 'aria-live': 'polite' }, `Page ${current} of ${pages}`),
      button('Next page', '›', current >= pages, () => onPageChange?.(current + 1)),
      button('Zoom out', '−', scale <= MIN_SCALE, () => zoom(scale - 0.25)),
      h('span', null, `${Math.round(scale * 100)}%`),
      button('Zoom in', '+', scale >= MAX_SCALE, () => zoom(scale + 0.25))
    ),
    h(PdfPage, { document: pdf.document, pdfjs: pdf.pdfjs, number: current, scale })
  )
}
PdfViewer.propTypes = { viewer: viewerShape.isRequired }
