import { memo, useEffect, useRef } from 'react'
import { modelDisplayName } from '@offgrid/models'
import type { ImageGenerationMetadata, OpenImage } from '../types'

/** How far outside the surface a click still counts as "beside it". */
const WAVE_REACH_PX = 32
const WAVE_MS = 900

/** Mark a surface while a click beside it sends a wave around its edge (drawn in main.css). */
function useEdgeWave(): React.RefObject<HTMLButtonElement | null> {
  const surface = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined
    const onPointerDown = (event: PointerEvent): void => {
      const element = surface.current
      if (!element || element.contains(event.target as Node)) return
      const box = element.getBoundingClientRect()
      if (box.width <= 0 || box.height <= 0) return
      const dx = Math.max(box.left - event.clientX, 0, event.clientX - box.right)
      const dy = Math.max(box.top - event.clientY, 0, event.clientY - box.bottom)
      if (Math.hypot(dx, dy) > WAVE_REACH_PX) return
      element.setAttribute('data-og-wave', '')
      clearTimeout(timer)
      timer = setTimeout(() => element.removeAttribute('data-og-wave'), WAVE_MS)
    }
    document.addEventListener('pointerdown', onPointerDown, true)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true)
      clearTimeout(timer)
    }
  }, [])
  return surface
}

function ImageMetadata({
  metadata
}: Readonly<{
  metadata?: ImageGenerationMetadata
}>): React.JSX.Element | null {
  if (!metadata) return null
  return (
    <p aria-label="Image generation metadata" className="mt-1.5 text-[10px] text-neutral-600">
      {metadata.width} × {metadata.height} · {metadata.steps} steps · CFG {metadata.cfgScale} · seed{' '}
      {metadata.seed}
      {metadata.model ? ` · ${modelDisplayName(metadata.model)}` : ''}
    </p>
  )
}

export const ChatImagePreview = memo(function ChatImagePreview({
  src,
  path,
  alt = 'Generated',
  metadata,
  className,
  fill = false,
  spacing,
  onOpen
}: Readonly<{
  src: string
  path?: string
  alt?: string
  metadata?: ImageGenerationMetadata
  className: string
  fill?: boolean
  /** Space around the picture, kept outside its edge. */
  spacing?: string
  onOpen: (image: OpenImage) => void
}>): React.JSX.Element {
  const surface = useEdgeWave()
  return (
    <div className={fill ? `w-full ${spacing ?? ''}` : spacing}>
      {/* A surface like every card: the field's light and click waves trace its edge. An <img>
          cannot draw them itself, so the button around it does, with the image's corners. */}
      <button
        ref={surface}
        type="button"
        data-og-surface=""
        aria-label={`Open ${alt}`}
        onClick={() => onOpen({ url: src, path })}
        className={`relative rounded-md ${fill ? 'block w-full max-w-full' : 'block max-w-full'}`}
      >
        {/* A block image: an inline one leaves a line gap under it, and the edge would trace
            the gap instead of the picture. */}
        <img
          src={src}
          alt={alt}
          className={`block ${className}`}
          loading="lazy"
          decoding="async"
          fetchPriority="low"
        />
      </button>
      <ImageMetadata metadata={metadata} />
    </div>
  )
})
