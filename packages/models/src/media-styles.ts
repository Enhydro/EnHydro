/**
 * Visual styles a person can add to a picture or a clip. One list for every host: Desktop and Mobile
 * show the same names and add the same words. A host bundles each style's preview by its `id`.
 */
export interface MediaStyle {
  /** Stable key: previews are named by it and a saved turn records it. */
  id: string;
  name: string;
  /** The words the style adds to the prompt. */
  words: string;
}

export const IMAGE_STYLES: readonly MediaStyle[] = Object.freeze([
  { id: "photoreal", name: "Photoreal", words: "photorealistic, sharp focus, high detail, 50mm photo" },
  { id: "cinematic", name: "Cinematic", words: "cinematic film still, dramatic lighting, shallow depth of field, color graded" },
  { id: "anime", name: "Anime", words: "anime illustration, clean lineart, vibrant colors" },
  { id: "sketch", name: "Sketch", words: "detailed pencil sketch on paper, monochrome line art" },
  { id: "watercolor", name: "Watercolor", words: "watercolor painting, soft washes, paper texture" },
  { id: "oil-painting", name: "Oil painting", words: "oil painting, visible brushstrokes, classical, rich color" },
  { id: "monochrome", name: "Monochrome", words: "black and white, high contrast, monochrome" },
  { id: "neon", name: "Neon", words: "neon-lit cyberpunk, glowing lights, night, moody" },
  { id: "3d-render", name: "3D render", words: "3D render, octane, soft studio lighting, subsurface detail" },
  { id: "steampunk", name: "Steampunk", words: "steampunk, brass and gears, victorian, intricate" },
  { id: "surreal", name: "Surreal", words: "surreal, dreamlike, imaginative composition" },
  { id: "vintage-film", name: "Vintage film", words: "vintage film photograph, faded colors, grain, 1970s" },
  { id: "minimal", name: "Minimal", words: "minimal flat design, clean, simple shapes, lots of negative space" },
  { id: "risograph", name: "Risograph", words: "risograph print, halftone texture, limited palette" },
  { id: "fantasy-art", name: "Fantasy art", words: "epic fantasy concept art, dramatic, highly detailed" },
  { id: "studio-portrait", name: "Studio portrait", words: "studio portrait, soft key light, bokeh background" },
]);

export const VIDEO_STYLES: readonly MediaStyle[] = Object.freeze([
  { id: "talking-head", name: "Talking head", words: "talking to the camera, waist-up, soft key light, shallow depth of field" },
  { id: "cinematic", name: "Cinematic", words: "cinematic wide shot, slow dolly in, anamorphic lens, film color grade" },
  { id: "product", name: "Product shot", words: "product commercial, slow turntable rotation, clean studio backdrop, soft key light" },
  { id: "nature", name: "Nature", words: "nature documentary, slow aerial drift, natural light" },
  { id: "animation", name: "Animation", words: "stylized 3D animation, soft shading, vibrant colors" },
  { id: "vintage", name: "Vintage film", words: "1970s 16mm film, faded colors, film grain, handheld camera" },
]);

export type MediaStyleKind = "image" | "video";

/** The style with this id for pictures or clips, if there is one. */
export function mediaStyle(kind: MediaStyleKind, id: string | null | undefined): MediaStyle | undefined {
  if (!id) return undefined;
  return (kind === "image" ? IMAGE_STYLES : VIDEO_STYLES).find((style) => style.id === id);
}

/** The prompt with the style's words after it; the prompt as it is with no style. */
export function withMediaStyle(prompt: string, style: MediaStyle | undefined): string {
  const text = prompt.trim();
  return style ? `${text}, ${style.words}` : text;
}
