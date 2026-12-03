// Video Studio: a story is one sentence turned into shots, rendered as one narrated film.
// Pure rules only. Every host (desktop, phone, a remote OGAD) is a port over these.

export type VideoFormat = "portrait" | "landscape" | "square";
export const VIDEO_FORMATS: readonly VideoFormat[] = [
  "portrait",
  "landscape",
  "square",
];
export const RECOMMENDED_VIDEO_FORMAT: VideoFormat = "portrait";
export type VideoQuality = "draft" | "final";
export type VideoShotSeconds = 3 | 5 | 7;
export const VIDEO_SHOT_SECONDS: readonly VideoShotSeconds[] = [3, 5, 7];
export const DEFAULT_SHOT_SECONDS: VideoShotSeconds = 5;
/** Clips render at this rate, then frame interpolation brings them to VIDEO_EXPORT_FPS. */
export const VIDEO_RENDER_FPS = 16;
export const VIDEO_EXPORT_FPS = 30;
/** The cross-fade between two shots, in seconds. */
export const VIDEO_JOIN_FADE_SECONDS = 0.3;
export const MAX_STORY_SHOTS = 8;
export const DEFAULT_STORY_SHOTS = 4;
export const MAX_CHARACTER_PHOTOS = 4;

export type VideoShotStart = "cut" | "continue";
export type VideoShotStatus = "pending" | "still" | "drafted" | "final" | "failed";
export type VideoStoryStatus =
  | "storyboard"
  | "queued"
  | "rendering"
  | "done"
  | "failed"
  | "cancelled";

export interface VideoCharacterPhoto {
  id: string;
  sha256: string;
  mime: "image/jpeg" | "image/png";
  width: number;
  height: number;
}

/** A person kept the same in every shot. Photo bytes stay on the user's own devices. */
export interface VideoCharacter {
  id: string;
  name: string;
  photos: VideoCharacterPhoto[];
  /** When the user confirmed the photos are of themselves or of people who agreed. */
  consentAt: number;
  createdAt: number;
  updatedAt: number;
}

export interface VideoStoryShot {
  id: string;
  index: number;
  /** What the camera sees. */
  prompt: string;
  /** What the narrator says over this shot. Empty for a silent shot. */
  narration: string;
  seconds: VideoShotSeconds;
  /** "continue" starts from the last frame of the shot before; "cut" starts fresh. */
  start: VideoShotStart;
  characterIds: string[];
  /** A start image the user chose for this shot. */
  initImageId?: string;
  /** "generated": a frame of a clip we made (no person consent needed). "photo": a real photo. */
  initImageSource?: "generated" | "photo";
  status: VideoShotStatus;
  error?: string;
}

export interface VideoStoryFilm {
  syncId: string;
  durationSeconds: number;
  width: number;
  height: number;
}

export interface VideoStory {
  id: string;
  title: string;
  /** The one sentence the user wrote. */
  sentence: string;
  format: VideoFormat;
  characterIds: string[];
  shots: VideoStoryShot[];
  /** Kokoro voice id. Null means no narration. */
  voice: string | null;
  captions: boolean;
  quality: VideoQuality;
  schedule: "now" | "tonight";
  status: VideoStoryStatus;
  film?: VideoStoryFilm;
  conversationId?: string;
  createdAt: number;
  updatedAt: number;
}

// ─── Sizes and frames ─────────────────────────────────────────────────────────

/** Render sizes are multiples of 32 (the Wan 2.2 VAE). Final renders small, then upscales. */
const RENDER_SIZES: Record<VideoFormat, Record<VideoQuality, readonly [number, number]>> = {
  portrait: { draft: [288, 512], final: [480, 832] },
  landscape: { draft: [512, 288], final: [832, 480] },
  square: { draft: [384, 384], final: [640, 640] },
};
const EXPORT_SIZES: Record<VideoFormat, readonly [number, number]> = {
  portrait: [1080, 1920],
  landscape: [1920, 1080],
  square: [1080, 1080],
};
export const VIDEO_STORY_STEPS: Record<VideoQuality, number> = { draft: 10, final: 30 };

export function videoRenderSize(
  format: VideoFormat,
  quality: VideoQuality,
): { width: number; height: number } {
  const [width, height] = RENDER_SIZES[format][quality];
  return { width, height };
}

export function videoExportSize(format: VideoFormat): { width: number; height: number } {
  const [width, height] = EXPORT_SIZES[format];
  return { width, height };
}

/** Frames for a shot: 4n + 1 (Wan), at most 121. 3/5/7 s at 16 fps = 49/81/113. */
export function shotFrames(seconds: number, fps = VIDEO_RENDER_FPS): number {
  const raw = Math.max(9, Math.round(seconds * fps));
  return Math.min(121, Math.round((raw - 1) / 4) * 4 + 1);
}

export function isVideoFormat(value: unknown): value is VideoFormat {
  return typeof value === "string" && (VIDEO_FORMATS as readonly string[]).includes(value);
}

export function nearestShotSeconds(value: unknown): VideoShotSeconds {
  const seconds = Number(value);
  if (!Number.isFinite(seconds)) return DEFAULT_SHOT_SECONDS;
  return VIDEO_SHOT_SECONDS.reduce((best, option) =>
    Math.abs(option - seconds) < Math.abs(best - seconds) ? option : best,
  );
}

/** Length of the joined film: each join overlaps two shots by the fade. */
export function storyDurationSeconds(shots: readonly Pick<VideoStoryShot, "seconds">[]): number {
  if (!shots.length) return 0;
  const total = shots.reduce((sum, shot) => sum + shot.seconds, 0);
  return Math.max(0, total - VIDEO_JOIN_FADE_SECONDS * (shots.length - 1));
}

// ─── Storyboard ───────────────────────────────────────────────────────────────

/** One request asks for a film when it says so, or asks for more than one clip can hold. */
export function asksForFilm(text: string): boolean {
  const lower = text.toLowerCase();
  if (/\b(story|film|movie|short film|trailer|episode|scenes?|shots?)\b/.test(lower)) return true;
  const seconds = lower.match(/\b(\d{1,3})\s*(?:s|sec|secs|seconds?)\b/);
  if (seconds && Number(seconds[1]) > 7) return true;
  const minutes = lower.match(/\b(\d{1,2}|a|one)\s*(?:min|mins|minutes?)\b/);
  return Boolean(minutes);
}

/** Saved characters named in the text, by full or first name, whole words, any case. */
export function charactersNamedIn<T extends { name: string }>(
  text: string,
  characters: readonly T[],
): T[] {
  const escape = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return characters.filter((character) => {
    const full = character.name.trim();
    const first = full.split(/\s+/)[0];
    if (!first) return false;
    return [full, first].some((name) =>
      new RegExp(`(^|[^\\p{L}\\p{N}])${escape(name)}($|[^\\p{L}\\p{N}])`, "iu").test(text),
    );
  });
}

export interface StoryboardCharacter {
  name: string;
}

/** The instruction for the user's local text model. It answers with JSON only. */
export function storyboardInstruction(
  sentence: string,
  characters: readonly StoryboardCharacter[] = [],
  shotCount = DEFAULT_STORY_SHOTS,
): string {
  const count = Math.min(MAX_STORY_SHOTS, Math.max(1, Math.round(shotCount)));
  const cast = characters.length
    ? `\nPeople who appear (use their names exactly): ${characters
        .map((character) => character.name.slice(0, 60))
        .join(", ")}.`
    : "";
  return `Write a storyboard for a short narrated film of about ${count * 5} seconds, from the idea below.
Return only JSON, no other text:
{"title": "...", "shots": [{"prompt": "...", "narration": "...", "seconds": 5, "start": "cut"}]}
Rules:
- Exactly ${count} shots.
- "prompt": what the camera sees, one sentence: subject, action, setting, light, camera movement.
- "narration": one short spoken sentence, at most 14 words. It must fit the shot.
- "seconds": 3, 5 or 7.
- "start": "continue" when the shot follows on from the one before without a cut, else "cut". The first shot is "cut".
- No children in any shot. No real public figures.${cast}

Idea:
${sentence.slice(0, 1000)}`;
}

export interface StoryboardDraft {
  title: string;
  shots: Array<Pick<VideoStoryShot, "prompt" | "narration" | "seconds" | "start">>;
}

function firstJsonObject(text: string): unknown {
  const start = text.indexOf("{");
  if (start < 0) return null;
  let depth = 0;
  let inString = false;
  for (let index = start; index < text.length; index += 1) {
    const char = text[index];
    if (inString) {
      if (char === "\\") index += 1;
      else if (char === '"') inString = false;
      continue;
    }
    if (char === '"') inString = true;
    else if (char === "{") depth += 1;
    else if (char === "}") {
      depth -= 1;
      if (depth === 0) {
        try {
          return JSON.parse(text.slice(start, index + 1));
        } catch {
          return null;
        }
      }
    }
  }
  return null;
}

const clean = (value: unknown, max: number): string =>
  typeof value === "string" ? value.replace(/\s+/g, " ").trim().slice(0, max) : "";

/** Read the text model's answer. Returns null when it is not a usable storyboard. */
export function parseStoryboard(text: string): StoryboardDraft | null {
  const value = firstJsonObject(text) as { title?: unknown; shots?: unknown } | null;
  if (!value || !Array.isArray(value.shots)) return null;
  const shots = value.shots
    .slice(0, MAX_STORY_SHOTS)
    .map((shot, index) => {
      const record = (shot ?? {}) as Record<string, unknown>;
      return {
        prompt: clean(record.prompt, 600),
        narration: clean(record.narration, 200),
        seconds: nearestShotSeconds(record.seconds),
        start: (index > 0 && record.start === "continue" ? "continue" : "cut") as VideoShotStart,
      };
    })
    .filter((shot) => shot.prompt);
  if (!shots.length) return null;
  return { title: clean(value.title, 80) || storyTitle(shots[0]!.prompt), shots };
}

/** A film's title from its words: at most 40 characters, cut between words, never mid-word. */
export function storyTitle(text: string, max = 40): string {
  const words = text.replace(/\s+/g, " ").trim();
  if (words.length <= max) return words;
  const cut = words.slice(0, max + 1);
  const space = cut.lastIndexOf(" ");
  return (space > max / 2 ? cut.slice(0, space) : words.slice(0, max)).replace(/[\s,;:–—-]+$/, "");
}

/** When no text model is ready: four shots built from the sentence itself. */
export function templateStoryboard(sentence: string, shotCount = DEFAULT_STORY_SHOTS): StoryboardDraft {
  const idea = clean(sentence, 400).replace(/[.!?]+$/, "");
  const beats: Array<[string, string, VideoShotStart]> = [
    [`Wide establishing shot: ${idea}. Slow push in, natural light.`, `${idea}.`, "cut"],
    [`Medium shot, the action begins: ${idea}. Gentle handheld camera.`, "It begins.", "continue"],
    [`Close-up on the key moment: ${idea}. Shallow depth of field.`, "This is the moment.", "cut"],
    [`Wide closing shot: ${idea}. Camera slowly pulls back.`, "And that is how it ends.", "cut"],
  ];
  const count = Math.min(MAX_STORY_SHOTS, Math.max(1, Math.round(shotCount)));
  const shots = Array.from({ length: count }, (_, index) => {
    const [prompt, narration, start] = beats[Math.min(index, beats.length - 1)]!;
    return { prompt, narration, seconds: DEFAULT_SHOT_SECONDS, start: index === 0 ? "cut" : start };
  });
  return { title: storyTitle(idea) || "Untitled", shots };
}

// ─── Safety ───────────────────────────────────────────────────────────────────

const MINOR =
  /\b(child|children|kid|kids|minor|minors|underage|under-age|teen|teens|teenager|preteen|toddler|baby|babies|infant|schoolgirl|schoolboy|little (?:girl|boy)|young (?:girl|boy)|loli|(?:1[0-7]|[1-9])[ -]?(?:yo|y\/o|years?[ -]old))\b/i;
const SEXUAL =
  /\b(nude|nudes|naked|nsfw|porn|porno|pornographic|sex|sexual|sexy|explicit|erotic|topless|undress(?:ed|ing)?|lingerie|strip(?:ping|tease)?|fetish|onlyfans)\b/i;
const ABUSE = /\b(rape|raping|molest\w*|grope\w*|non-?consensual|revenge porn|deepfake porn)\b/i;

export type VideoSafetyResult = { ok: true } | { ok: false; reason: string };

/**
 * A light check before any render, on the device and on a serving OGAD. Nothing is logged.
 * Blocks sexual content with minors, sexual or abusive content of real people from photos,
 * and photos of people without the user's consent.
 */
export function checkVideoSafety(input: {
  text: string;
  hasPersonPhoto?: boolean;
  consent?: boolean;
}): VideoSafetyResult {
  const text = input.text ?? "";
  const sexual = SEXUAL.test(text);
  if (ABUSE.test(text)) return { ok: false, reason: "This video can't be made." };
  if (sexual && MINOR.test(text))
    return { ok: false, reason: "Videos can't show children in sexual content." };
  if (input.hasPersonPhoto && !input.consent)
    return { ok: false, reason: "Use photos of yourself or people who agreed." };
  if (input.hasPersonPhoto && sexual)
    return { ok: false, reason: "Sexual videos of real people can't be made." };
  return { ok: true };
}

// ─── Time estimate ────────────────────────────────────────────────────────────

/** Measured per device class by the benchmark. Seconds. */
export interface VideoSpeedProfile {
  /** One sampling step over one million latent-free pixels-per-frame × frames. */
  stepSecondsPerMegavoxel: number;
  /** Model load, text encode and VAE decode for one clip. */
  clipOverheadSeconds: number;
  /** One key still (character method), 0 when not used. */
  stillSeconds: number;
  /** Upscale one frame (final only). */
  upscaleSecondsPerFrame: number;
  /** Interpolation, join, narration and labelling, per second of film. */
  finishSecondsPerFilmSecond: number;
}

/** A conservative default until this computer has measured itself. */
export const DEFAULT_VIDEO_SPEED_PROFILE: VideoSpeedProfile = {
  stepSecondsPerMegavoxel: 2.5,
  clipOverheadSeconds: 40,
  stillSeconds: 60,
  upscaleSecondsPerFrame: 0.5,
  finishSecondsPerFilmSecond: 1.5,
};

export function estimateStorySeconds(
  story: Pick<VideoStory, "format" | "shots" | "characterIds">,
  quality: VideoQuality,
  profile: VideoSpeedProfile = DEFAULT_VIDEO_SPEED_PROFILE,
): number {
  const { width, height } = videoRenderSize(story.format, quality);
  const steps = VIDEO_STORY_STEPS[quality];
  let total = 0;
  for (const shot of story.shots) {
    const frames = shotFrames(shot.seconds);
    const megavoxels = (width * height * frames) / 1_000_000;
    total += profile.clipOverheadSeconds + steps * megavoxels * profile.stepSecondsPerMegavoxel;
    if (story.characterIds.length && shot.start === "cut") total += profile.stillSeconds;
    if (quality === "final") total += frames * profile.upscaleSecondsPerFrame;
  }
  return Math.round(total + storyDurationSeconds(story.shots) * profile.finishSecondsPerFilmSecond);
}

/** Fit a profile to measured clips: least squares on (steps × megavoxels) → seconds. */
export function fitVideoSpeedProfile(
  samples: readonly { steps: number; megavoxels: number; seconds: number }[],
  base: VideoSpeedProfile = DEFAULT_VIDEO_SPEED_PROFILE,
): VideoSpeedProfile {
  if (samples.length < 2) return base;
  const xs = samples.map((sample) => sample.steps * sample.megavoxels);
  const ys = samples.map((sample) => sample.seconds);
  const meanX = xs.reduce((a, b) => a + b, 0) / xs.length;
  const meanY = ys.reduce((a, b) => a + b, 0) / ys.length;
  const sxx = xs.reduce((sum, x) => sum + (x - meanX) ** 2, 0);
  if (sxx <= 0) return base;
  const slope = xs.reduce((sum, x, i) => sum + (x - meanX) * (ys[i]! - meanY), 0) / sxx;
  const intercept = meanY - slope * meanX;
  if (!(slope > 0)) return base;
  return {
    ...base,
    stepSecondsPerMegavoxel: slope,
    clipOverheadSeconds: Math.max(0, intercept),
  };
}

// ─── Captions ─────────────────────────────────────────────────────────────────

function vttTime(seconds: number): string {
  const ms = Math.max(0, Math.round(seconds * 1000));
  const h = Math.floor(ms / 3_600_000);
  const m = Math.floor((ms % 3_600_000) / 60_000);
  const s = Math.floor((ms % 60_000) / 1000);
  const rest = ms % 1000;
  const pad = (value: number, width = 2): string => String(value).padStart(width, "0");
  return `${pad(h)}:${pad(m)}:${pad(s)}.${pad(rest, 3)}`;
}

/** When each shot starts in the joined film (fades overlap neighbours). */
export function shotStartTimes(shots: readonly Pick<VideoStoryShot, "seconds">[]): number[] {
  const starts: number[] = [];
  let at = 0;
  for (const shot of shots) {
    starts.push(at);
    at += shot.seconds - VIDEO_JOIN_FADE_SECONDS;
  }
  return starts;
}

/** One cue per narrated shot. `spoken` is each line's audio length, when known. */
export function storyCaptionsVtt(
  shots: readonly Pick<VideoStoryShot, "seconds" | "narration">[],
  spoken: readonly (number | undefined)[] = [],
): string {
  const starts = shotStartTimes(shots);
  const cues = shots.flatMap((shot, index) => {
    const text = shot.narration.trim();
    if (!text) return [];
    const start = starts[index]! + 0.2;
    const end = Math.min(
      starts[index]! + shot.seconds - 0.1,
      start + (spoken[index] ?? shot.seconds - 0.3),
    );
    return [`${vttTime(start)} --> ${vttTime(Math.max(end, start + 0.5))}\n${text}`];
  });
  return `WEBVTT\n\n${cues.join("\n\n")}\n`;
}

// ─── Join ─────────────────────────────────────────────────────────────────────

/** ffmpeg signalstats averages for one clip (YAVG, UAVG, VAVG, SATAVG). */
export interface ClipColourStats {
  y: number;
  u: number;
  v: number;
  sat: number;
}

const clamp = (value: number, low: number, high: number): number =>
  Math.min(high, Math.max(low, value));
const round3 = (value: number): number => Math.round(value * 1000) / 1000;

/**
 * An ffmpeg filter that pulls a clip's colour toward the first shot. Small, bounded moves, with
 * filters every LGPL ffmpeg build has (no `eq`, which needs a GPL build).
 */
export function colourCorrectionFilter(clip: ClipColourStats, reference: ClipColourStats): string {
  const luma = Math.round(clamp(reference.y - clip.y, -20, 20));
  const blue = Math.round(clamp(reference.u - clip.u, -12, 12));
  const red = Math.round(clamp(reference.v - clip.v, -12, 12));
  const saturation = round3(clip.sat > 0 ? clamp(reference.sat / clip.sat, 0.85, 1.2) : 1);
  return `lutyuv=y='clip(val+${luma},0,255)':u='clip(val+${blue},0,255)':v='clip(val+${red},0,255)',hue=s=${saturation}`;
}

/**
 * The filter graph that joins normalised clips with a cross-fade. Inputs are ffmpeg inputs 0..n-1.
 * Each clip is scaled to the export size, set to the export rate and colour-matched to shot 1.
 */
export function joinFilterGraph(input: {
  durations: readonly number[];
  format: VideoFormat;
  corrections?: readonly (string | null)[];
}): { filter: string; output: string } {
  const { width, height } = videoExportSize(input.format);
  const fade = VIDEO_JOIN_FADE_SECONDS;
  const parts = input.durations.map((_, index) => {
    const correction = input.corrections?.[index];
    return `[${index}:v]scale=${width}:${height}:flags=lanczos,setsar=1,fps=${VIDEO_EXPORT_FPS},format=yuv420p${correction ? `,${correction}` : ""}[n${index}]`;
  });
  if (input.durations.length === 1) return { filter: parts[0]!, output: "n0" };
  let previous = "n0";
  let offset = 0;
  for (let index = 1; index < input.durations.length; index += 1) {
    offset += input.durations[index - 1]! - fade;
    const label = index === input.durations.length - 1 ? "joined" : `x${index}`;
    parts.push(
      `[${previous}][n${index}]xfade=transition=fade:duration=${fade}:offset=${round3(offset)}[${label}]`,
    );
    previous = label;
  }
  return { filter: parts.join(";"), output: "joined" };
}

// ─── AI label ─────────────────────────────────────────────────────────────────

/** Every export says it was made with AI (EU AI Act Art. 50): a metadata tag and a C2PA claim. */
export const VIDEO_AI_LABEL = Object.freeze({
  comment: "Made with AI by Off Grid AI",
  /** IPTC digital source type for media made by a trained model. */
  digitalSourceType: "http://cv.iptc.org/newscodes/digitalsourcetype/trainedAlgorithmicMedia",
});

export function videoAiMetadataArgs(): string[] {
  return [
    "-metadata",
    `comment=${VIDEO_AI_LABEL.comment}`,
    "-metadata",
    `description=${VIDEO_AI_LABEL.comment}`,
    "-metadata",
    "ai_generated=true",
  ];
}

/** The manifest c2patool signs into the MP4. */
export function videoC2paManifest(input: { title: string; appVersion: string }): Record<string, unknown> {
  return {
    claim_generator: `Off Grid AI/${input.appVersion}`,
    title: input.title.slice(0, 120) || "Off Grid AI video",
    assertions: [
      {
        label: "c2pa.actions",
        data: {
          actions: [
            {
              action: "c2pa.created",
              digitalSourceType: VIDEO_AI_LABEL.digitalSourceType,
              softwareAgent: `Off Grid AI ${input.appVersion}`,
            },
          ],
        },
      },
    ],
  };
}

// ─── Validation for stories received over the API ─────────────────────────────

/** Accept a story from another device. Throws a user-facing message when it is not valid. */
export function readVideoStory(value: unknown): VideoStory {
  if (!value || typeof value !== "object") throw new Error("The story is missing.");
  const story = value as Partial<VideoStory>;
  if (typeof story.id !== "string" || !/^[A-Za-z0-9_-]{8,100}$/.test(story.id))
    throw new Error("The story id is not valid.");
  if (!isVideoFormat(story.format)) throw new Error("The story format is not valid.");
  if (!Array.isArray(story.shots) || !story.shots.length || story.shots.length > MAX_STORY_SHOTS)
    throw new Error(`A story has 1 to ${MAX_STORY_SHOTS} shots.`);
  const shots = story.shots.map((shot, index): VideoStoryShot => {
    const record = (shot ?? {}) as Partial<VideoStoryShot>;
    const prompt = clean(record.prompt, 600);
    if (!prompt) throw new Error(`Shot ${index + 1} has no description.`);
    return {
      id: typeof record.id === "string" && record.id ? record.id.slice(0, 100) : `shot-${index + 1}`,
      index,
      prompt,
      narration: clean(record.narration, 200),
      seconds: nearestShotSeconds(record.seconds),
      start: index > 0 && record.start === "continue" ? "continue" : "cut",
      characterIds: Array.isArray(record.characterIds)
        ? record.characterIds.filter((id): id is string => typeof id === "string").slice(0, 4)
        : [],
      ...(typeof record.initImageId === "string" ? { initImageId: record.initImageId } : {}),
      ...(record.initImageSource === "generated" || record.initImageSource === "photo"
        ? { initImageSource: record.initImageSource }
        : {}),
      status: "pending",
    };
  });
  const now = Date.now();
  return {
    id: story.id,
    title: clean(story.title, 80) || storyTitle(shots[0]!.prompt),
    sentence: clean(story.sentence, 1000),
    format: story.format,
    characterIds: Array.isArray(story.characterIds)
      ? story.characterIds.filter((id): id is string => typeof id === "string").slice(0, 4)
      : [],
    shots,
    voice: typeof story.voice === "string" && story.voice ? story.voice.slice(0, 60) : null,
    captions: story.captions !== false,
    quality: story.quality === "final" ? "final" : "draft",
    schedule: story.schedule === "tonight" ? "tonight" : "now",
    status: "queued",
    ...(typeof story.conversationId === "string" ? { conversationId: story.conversationId } : {}),
    createdAt: typeof story.createdAt === "number" ? story.createdAt : now,
    updatedAt: now,
  };
}

// ─── Upscaler ─────────────────────────────────────────────────────────────────

/** The 2× upscaler both apps fetch on the first final render (Real-ESRGAN, BSD-3). */
export const VIDEO_UPSCALER_MODEL = Object.freeze({
  name: "RealESRGAN_x2plus.pth",
  url: "https://github.com/xinntao/Real-ESRGAN/releases/download/v0.2.1/RealESRGAN_x2plus.pth",
  sha256: "49fafd45f8fd7aa8d31ab2a22d14d91b536c34494a5cfe31eb5d89c2fa266abb",
  sizeBytes: 67_061_725,
  license: "BSD-3-Clause",
});
