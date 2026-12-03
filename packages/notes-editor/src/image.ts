// Images, videos and files: Markdown's ![alt](src). A file on this computer shows itself (through
// the app's media URL); a web image shows a card that saves a copy into the note (the page loads
// nothing from the web); any other file is a card that opens it.

import type { Node as TiptapNode } from '@tiptap/core'
import Image, { type ImageOptions } from '@tiptap/extension-image'
import type { Node as PMNode } from '@tiptap/pm/model'
import type { PageContext } from './nodes'
import { baseName, IMAGE, mediaUrl, relPath, resolveSrc, VIDEO, type Attach } from './media'
import { ICON } from './style'

const esc = (s: string): string =>
  s.replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c
  )

export function MediaImage(ctx: PageContext, attach: Attach): TiptapNode<ImageOptions> {
  return Image.extend({
    draggable: true,
    addNodeView() {
      return ({ node, getPos, editor }) => {
        const dom = document.createElement('span')
        dom.className = 'npg-media'
        let current: PMNode = node
        let generation = 0
        const card = (
          icon: string,
          title: string,
          sub: string,
          button: string,
          bad = false
        ): void => {
          dom.innerHTML = `<span class="npg-card${bad ? ' bad' : ''}">${icon}<b>${esc(title)}</b>${sub ? `<span>${esc(sub)}</span>` : ''}${button}</span>`
        }
        const paint = (n: PMNode): void => {
          const mine = ++generation
          const src = String(n.attrs.src ?? '')
          const alt = String(n.attrs.alt ?? '')
          const r = resolveSrc(ctx.dir(), src)
          if ('web' in r) {
            let host = ''
            try {
              host = new URL(src).host
            } catch {
              /* not a URL */
            }
            const save =
              editor.isEditable && /^https?:/i.test(src)
                ? '<button data-get>Save a copy in this note</button>'
                : ''
            return card(ICON.web, alt || 'Image', host, save)
          }
          const file = r.file
          const shows = VIDEO.test(file) || IMAGE.test(file) || !/\.\w+$/.test(file)
          if (!shows)
            return card(ICON.file, alt || baseName(file), '', '<button data-open>Open</button>')
          void mediaUrl(file).then((url) => {
            if (mine !== generation) return
            if (!url) return card(ICON.file, alt || src, `not found: ${src}`, '', true)
            dom.innerHTML = VIDEO.test(file)
              ? `<video controls preload="metadata" src="${esc(url)}"></video>`
              : `<img src="${esc(url)}" alt="${esc(alt)}" draggable="false">`
            dom
              .querySelector('img')
              ?.addEventListener(
                'error',
                () => card(ICON.file, alt || src, `not found: ${src}`, '', true),
                {
                  once: true
                }
              )
          })
        }
        paint(node)
        dom.addEventListener('mousedown', (e) => {
          if ((e.target as HTMLElement).closest('button,video')) e.stopPropagation()
        })
        dom.addEventListener('click', (e) => {
          const target = e.target as HTMLElement
          const r = resolveSrc(ctx.dir(), String(current.attrs.src ?? ''))
          if (target.closest('[data-open]') && 'file' in r) ctx.open(r.file)
          if (target.closest('[data-get]') && 'web' in r) {
            ctx.message('Saving the image…')
            void attach.url(r.web).then((paths) => {
              const p = paths[0]
              const pos = getPos()
              if (!p || typeof pos !== 'number' || editor.isDestroyed) return
              editor.view.dispatch(
                editor.state.tr.setNodeMarkup(pos, undefined, {
                  ...current.attrs,
                  src: relPath(ctx.dir(), p)
                })
              )
            })
          }
        })
        return {
          dom,
          update: (n: PMNode) => {
            if (n.type !== current.type) return false
            const changed = n.attrs.src !== current.attrs.src || n.attrs.alt !== current.attrs.alt
            current = n
            if (changed) paint(n)
            return true
          },
          stopEvent: (e: Event) => !!(e.target as HTMLElement).closest('button,video'),
          ignoreMutation: () => true
        }
      }
    }
  }).configure({ inline: true, allowBase64: false })
}
