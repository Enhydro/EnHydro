export const MODEL_TRANSFER_CATEGORIES = [
  "text",
  "image",
  "video",
  "voice",
  "transcription",
] as const;

export type ModelTransferCategory = (typeof MODEL_TRANSFER_CATEGORIES)[number];
export type ModelTransferCategoryFilter = "all" | ModelTransferCategory;

export const MODEL_TRANSFER_CATEGORY_LABELS: Readonly<
  Record<ModelTransferCategory, string>
> = {
  text: "Text",
  image: "Image",
  video: "Video",
  voice: "Voice",
  transcription: "Transcription",
};

export interface ModelTransferPickerItem {
  kind: string;
}

export interface ModelTransferSection<T extends ModelTransferPickerItem> {
  category: ModelTransferCategory;
  label: string;
  items: T[];
}

/** One model taxonomy for every transfer picker. Vision is a capability of a text model. */
export function modelTransferCategory(
  kind: string,
): ModelTransferCategory | null {
  if (kind === "text" || kind === "vision") return "text";
  if (kind === "image") return "image";
  if (kind === "video") return "video";
  if (kind === "voice") return "voice";
  if (kind === "transcription" || kind === "whisper") {
    return "transcription";
  }
  return null;
}

/** Ordered, non-empty sections. Filtering never changes the order inside a section. */
export function groupModelTransferItems<T extends ModelTransferPickerItem>(
  items: readonly T[],
  filter: ModelTransferCategoryFilter = "all",
): ModelTransferSection<T>[] {
  return MODEL_TRANSFER_CATEGORIES.filter(
    (category) => filter === "all" || category === filter,
  )
    .map((category) => ({
      category,
      label: MODEL_TRANSFER_CATEGORY_LABELS[category],
      items: items.filter(
        (item) => modelTransferCategory(item.kind) === category,
      ),
    }))
    .filter((section) => section.items.length > 0);
}
