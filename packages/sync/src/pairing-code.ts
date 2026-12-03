export const PAIRING_CODE_LENGTH = 8;
export const PAIRING_CODE_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

export const PAIRING_CODE_COPY = {
  label: "Pairing code",
  // One line. That the code persists until rotated is implied by the button next to it, and saying
  // "pair with this device" to someone looking at this device is words for their own sake.
  description: "Enter this code on the device you are pairing.",
  privacy: "The code is used only between these devices.",
  rotateLabel: "Generate new code",
} as const;

export interface PairingCodePersistence {
  load(): string | null | Promise<string | null>;
  save(code: string): void | Promise<void>;
}

export interface PairingCodeSnapshot {
  status: "idle" | "loading" | "ready" | "rotating" | "error";
  code?: string;
  displayCode?: string;
  copy: typeof PAIRING_CODE_COPY;
  actions: {
    rotate: {
      visible: true;
      enabled: boolean;
      label: typeof PAIRING_CODE_COPY.rotateLabel;
    };
  };
  error?: string;
}

export interface PersistentPairingCodeOptions {
  persistence: PairingCodePersistence;
  randomBytes(length: number): Uint8Array;
}

export class PersistentPairingCode {
  private snapshot: PairingCodeSnapshot = pairingCodeSnapshot("idle");
  private listeners = new Set<(snapshot: PairingCodeSnapshot) => void>();
  private startPromise: Promise<PairingCodeSnapshot> | null = null;

  constructor(private readonly options: PersistentPairingCodeOptions) {}

  getSnapshot(): PairingCodeSnapshot {
    return {
      ...this.snapshot,
      copy: { ...this.snapshot.copy },
      actions: { rotate: { ...this.snapshot.actions.rotate } },
    };
  }

  onChanged(listener: (snapshot: PairingCodeSnapshot) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  start(): Promise<PairingCodeSnapshot> {
    if (this.snapshot.status === "ready") {
      return Promise.resolve(this.getSnapshot());
    }
    if (this.startPromise) return this.startPromise;
    this.startPromise = this.loadOrCreate().finally(() => {
      this.startPromise = null;
    });
    return this.startPromise;
  }

  currentCode(): string {
    const code = this.snapshot.code;
    if (!code) throw new Error("The pairing code is not ready.");
    return code;
  }

  async rotate(): Promise<PairingCodeSnapshot> {
    if (!this.snapshot.code) await this.start();
    const current = this.currentCode();
    this.update(pairingCodeSnapshot("rotating", current));
    try {
      let next = createPairingCode(this.options.randomBytes);
      for (let attempt = 0; next === current && attempt < 8; attempt += 1) {
        next = createPairingCode(this.options.randomBytes);
      }
      if (next === current)
        throw new Error("A new pairing code could not be generated.");
      await this.options.persistence.save(next);
      this.update(pairingCodeSnapshot("ready", next));
      return this.getSnapshot();
    } catch (cause) {
      const error = errorMessage(cause);
      this.update(pairingCodeSnapshot("error", current, error));
      throw cause;
    }
  }

  private async loadOrCreate(): Promise<PairingCodeSnapshot> {
    this.update(pairingCodeSnapshot("loading"));
    try {
      const stored = parsePairingCode(await this.options.persistence.load());
      const code = stored ?? createPairingCode(this.options.randomBytes);
      if (!stored) await this.options.persistence.save(code);
      this.update(pairingCodeSnapshot("ready", code));
      return this.getSnapshot();
    } catch (cause) {
      const error = errorMessage(cause);
      this.update(pairingCodeSnapshot("error", undefined, error));
      throw cause;
    }
  }

  private update(snapshot: PairingCodeSnapshot): void {
    this.snapshot = snapshot;
    const copy = this.getSnapshot();
    for (const listener of this.listeners) listener(copy);
  }
}

export function createPairingCode(
  randomBytes: (length: number) => Uint8Array,
): string {
  const characters: string[] = [];
  const largestUnbiasedByte =
    Math.floor(256 / PAIRING_CODE_ALPHABET.length) *
    PAIRING_CODE_ALPHABET.length;

  for (let attempt = 0; characters.length < PAIRING_CODE_LENGTH; attempt += 1) {
    if (attempt >= 8) {
      throw new Error("Secure random bytes are unavailable.");
    }
    const bytes = randomBytes((PAIRING_CODE_LENGTH - characters.length) * 2);
    if (!(bytes instanceof Uint8Array) || bytes.length === 0) {
      throw new Error("Secure random bytes are unavailable.");
    }
    for (const byte of bytes) {
      if (byte >= largestUnbiasedByte) continue;
      characters.push(
        PAIRING_CODE_ALPHABET[byte % PAIRING_CODE_ALPHABET.length],
      );
      if (characters.length === PAIRING_CODE_LENGTH) break;
    }
  }
  return characters.join("");
}

export function parsePairingCode(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const normalized = value.toUpperCase().replace(/[\s-]+/g, "");
  if (normalized.length !== PAIRING_CODE_LENGTH) return undefined;
  return [...normalized].every((character) =>
    PAIRING_CODE_ALPHABET.includes(character),
  )
    ? normalized
    : undefined;
}

export function requirePairingCode(value: unknown): string {
  const code = parsePairingCode(value);
  if (!code) {
    throw new Error(
      `Enter the ${PAIRING_CODE_LENGTH}-character pairing code shown on the other device.`,
    );
  }
  return code;
}

export function formatPairingCodeInput(value: unknown): string {
  if (typeof value !== "string") return "";
  const normalized = [...value.toUpperCase()]
    .filter((character) => PAIRING_CODE_ALPHABET.includes(character))
    .slice(0, PAIRING_CODE_LENGTH)
    .join("");
  if (normalized.length <= 4) return normalized;
  return `${normalized.slice(0, 4)}-${normalized.slice(4)}`;
}

export function formatPairingCode(code: string): string {
  const normalized = requirePairingCode(code);
  return `${normalized.slice(0, 4)}-${normalized.slice(4)}`;
}

const pairingCodeSnapshot = (
  status: PairingCodeSnapshot["status"],
  code?: string,
  error?: string,
): PairingCodeSnapshot => ({
  status,
  ...(code ? { code, displayCode: formatPairingCode(code) } : {}),
  copy: PAIRING_CODE_COPY,
  actions: {
    rotate: {
      visible: true,
      enabled: Boolean(code) && status !== "rotating",
      label: PAIRING_CODE_COPY.rotateLabel,
    },
  },
  ...(error ? { error } : {}),
});

const errorMessage = (cause: unknown): string =>
  cause instanceof Error ? cause.message : String(cause);
