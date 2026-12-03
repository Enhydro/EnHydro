// One-time codes for vault items on a device without WebCrypto (the phone): RFC 6238 TOTP over
// RFC 4226 HOTP, with the same otpauth:// rules the desktop and the extension apply when they preview
// a secret. Synchronous, pure, no I/O.
import { hmac } from "@noble/hashes/hmac";
import { sha1 } from "@noble/hashes/legacy";
import { sha256, sha512 } from "@noble/hashes/sha2";

export type VaultTotpAlgorithm = "SHA-1" | "SHA-256" | "SHA-512";

export interface VaultTotpParams {
  algorithm: VaultTotpAlgorithm;
  digits: 6 | 7 | 8;
  period: number;
}

export interface VaultTotpCode {
  code: string;
  /** Epoch ms at which this code stops being valid. */
  expiresAt: number;
  period: number;
}

const DEFAULT_PARAMS: VaultTotpParams = { algorithm: "SHA-1", digits: 6, period: 30 };
const BASE32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const HASHES = { "SHA-1": sha1, "SHA-256": sha256, "SHA-512": sha512 } as const;
const ALGORITHMS: Readonly<Record<string, VaultTotpAlgorithm>> = {
  SHA1: "SHA-1",
  SHA256: "SHA-256",
  SHA512: "SHA-512",
};

/** RFC 4648 base32; spaces, dashes and padding ignored. Null on any other character. */
export function vaultBase32Decode(input: string): Uint8Array | null {
  const clean = input.replace(/[\s=-]/g, "").toUpperCase();
  const out: number[] = [];
  let buffer = 0;
  let bits = 0;
  for (const ch of clean) {
    const v = BASE32.indexOf(ch);
    if (v < 0) return null;
    buffer = ((buffer << 5) | v) & 0xffff;
    bits += 5;
    if (bits >= 8) {
      bits -= 8;
      out.push((buffer >>> bits) & 0xff);
    }
  }
  return new Uint8Array(out);
}

function counterBytes(counter: number): Uint8Array {
  const buf = new Uint8Array(8);
  let c = counter;
  for (let i = 7; i >= 0; i -= 1) {
    buf[i] = c & 0xff;
    c = Math.floor(c / 256);
  }
  return buf;
}

function hotp(secret: Uint8Array, counter: number, params: VaultTotpParams): string {
  const mac = hmac(HASHES[params.algorithm], secret, counterBytes(counter));
  const offset = mac[mac.length - 1]! & 0x0f;
  const bin =
    ((mac[offset]! & 0x7f) << 24) | (mac[offset + 1]! << 16) | (mac[offset + 2]! << 8) | mac[offset + 3]!;
  return String(bin % 10 ** params.digits).padStart(params.digits, "0");
}

function safeDecode(s: string): string | null {
  try {
    return decodeURIComponent(s);
  } catch {
    return null;
  }
}

/** The secret and parameters in an otpauth://totp/ URI, or null for anything else. */
function parseOtpAuth(uri: string): { secret: Uint8Array; params: VaultTotpParams } | null {
  const match = /^otpauth:\/\/totp\/([^?#]*)(?:\?([^#]*))?/i.exec(uri.trim());
  if (!match || safeDecode(match[1] ?? "") === null) return null;
  const query = new Map<string, string>();
  for (const part of (match[2] ?? "").split("&")) {
    if (!part) continue;
    const eq = part.indexOf("=");
    const key = safeDecode(eq < 0 ? part : part.slice(0, eq));
    const value = safeDecode(eq < 0 ? "" : part.slice(eq + 1).replace(/\+/g, " "));
    if (key === null || value === null) return null;
    query.set(key.toLowerCase(), value);
  }
  const secret = vaultBase32Decode(query.get("secret") ?? "");
  const algorithm = ALGORITHMS[(query.get("algorithm") ?? "SHA1").toUpperCase()];
  const digitsText = query.get("digits") ?? "6";
  const periodText = query.get("period") ?? "30";
  const period = Number(periodText);
  if (!secret || secret.length === 0 || !algorithm) return null;
  if (digitsText !== "6" && digitsText !== "7" && digitsText !== "8") return null;
  if (!/^\d+$/.test(periodText) || period < 1 || period > 3600) return null;
  return { secret, params: { algorithm, digits: Number(digitsText) as 6 | 7 | 8, period } };
}

/** The current code for a stored secret (a bare base32 secret or an otpauth:// URI); null if neither. */
export function vaultTotpCode(input: string, nowMs: number): VaultTotpCode | null {
  const trimmed = input.trim();
  const parsed = /^otpauth:/i.test(trimmed)
    ? parseOtpAuth(trimmed)
    : (() => {
        const secret = vaultBase32Decode(trimmed);
        return secret && secret.length > 0 ? { secret, params: DEFAULT_PARAMS } : null;
      })();
  if (!parsed) return null;
  const step = Math.floor(nowMs / 1000 / parsed.params.period);
  return {
    code: hotp(parsed.secret, step, parsed.params),
    expiresAt: (step + 1) * parsed.params.period * 1000,
    period: parsed.params.period,
  };
}
