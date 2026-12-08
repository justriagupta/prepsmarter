import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { CanvasError } from "./canvas-error";

const VERSION = "v1";

function secret(): string {
  const value = process.env.CANVAS_TOKEN_SECRET || process.env.BETTER_AUTH_SECRET;
  if (!value) {
    throw new CanvasError(
      "Canvas tokens can't be encrypted yet. Set CANVAS_TOKEN_SECRET (or BETTER_AUTH_SECRET) and try again.",
    );
  }
  return value;
}

function key(): Buffer {
  return createHash("sha256").update(secret()).digest();
}

/** AES-256-GCM. Format: v1.<iv>.<auth tag>.<ciphertext>, base64url. */
export function encryptToken(token: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(), iv);
  const encrypted = Buffer.concat([cipher.update(token, "utf8"), cipher.final()]);
  return [
    VERSION,
    iv.toString("base64url"),
    cipher.getAuthTag().toString("base64url"),
    encrypted.toString("base64url"),
  ].join(".");
}

export function decryptToken(payload: string): string {
  const [version, ivPart, tagPart, dataPart] = payload.split(".");
  if (version !== VERSION || !ivPart || !tagPart || !dataPart) {
    throw new CanvasError("The saved Canvas token is unreadable. Reconnect Canvas in Settings.");
  }

  try {
    const decipher = createDecipheriv("aes-256-gcm", key(), Buffer.from(ivPart, "base64url"));
    decipher.setAuthTag(Buffer.from(tagPart, "base64url"));
    return Buffer.concat([
      decipher.update(Buffer.from(dataPart, "base64url")),
      decipher.final(),
    ]).toString("utf8");
  } catch {
    throw new CanvasError("The saved Canvas token is unreadable. Reconnect Canvas in Settings.");
  }
}
