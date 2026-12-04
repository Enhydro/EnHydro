import { EditorState } from '@codemirror/state'
import { EditorView, lineNumbers } from '@codemirror/view'
import PropTypes from 'prop-types'
import { createElement as h, useEffect, useRef } from 'react'
import { cx } from '../../internal/part.js'
import { PdfViewer, viewerShape } from './pdf-viewer.js'

function TextPane({ text }) {
  const host = useRef(null)
  useEffect(() => {
    const view = new EditorView({
      parent: host.current,
      state: EditorState.create({
        doc: text,
        extensions: [
          lineNumbers(),
          EditorView.lineWrapping,
          EditorState.readOnly.of(true),
          EditorView.contentAttributes.of({ 'aria-label': 'File text', 'aria-readonly': 'true' })
        ]
      })
    })
    return () => view.destroy()
  }, [text])
  return h('div', { ref: host, className: 'ogad-file-text' })
}
TextPane.propTypes = { text: PropTypes.string.isRequired }

const RENDERERS = {
  loading: () => h('p', { role: 'status', className: 'ogad-file-note' }, 'Loading preview…'),
  unavailable: ({ message }) => h('p', { role: 'alert', className: 'ogad-file-note' }, message),
  text: ({ text }) => h(TextPane, { text }),
  audio: ({ src, autoPlay }) =>
    h('audio', { src, autoPlay, controls: true, className: 'ogad-file-media' }),
  video: ({ src, autoPlay }) =>
    h('video', { src, autoPlay, controls: true, className: 'ogad-file-media' }),
  pdf: ({ viewer }) => h(PdfViewer, { viewer })
}

/** One surface for every kind of file the app previews. */
export function FilePreview({ preview, className, ...props }) {
  return h(
    'div',
    {
      ...props,
      'data-slot': 'file-preview',
      'data-kind': preview.kind,
      className: cx('ogad-file-preview', className)
    },
    RENDERERS[preview.kind](preview)
  )
}
FilePreview.propTypes = {
  preview: PropTypes.shape({
    kind: PropTypes.oneOf(Object.keys(RENDERERS)).isRequired,
    message: PropTypes.string,
    text: PropTypes.string,
    src: PropTypes.string,
    autoPlay: PropTypes.bool,
    viewer: viewerShape
  }).isRequired,
  className: PropTypes.string
}
