import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { ApiError } from "@/lib/api-response";

function getEncryptionKey(): Buffer {
  const value = process.env.COURIER_ENCRYPTION_KEY;
  if (!value) {
    throw new ApiError(
      "Courier encryption is not configured. Set COURIER_ENCRYPTION_KEY.",
      503,
    );
  }

  const key =
    /^[\da-f]{64}$/i.test(value) ? Buffer.from(value, "hex") : Buffer.from(value, "base64");
  if (key.length !== 32) {
    throw new ApiError(
      "COURIER_ENCRYPTION_KEY must encode exactly 32 bytes as hex or base64.",
      503,
    );
  }
  return key;
}

export function encryptSecret(secret: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", getEncryptionKey(), iv);
  const ciphertext = Buffer.concat([
    cipher.update(secret, "utf8"),
    cipher.final(),
  ]);
  return [
    iv.toString("base64"),
    cipher.getAuthTag().toString("base64"),
    ciphertext.toString("base64"),
  ].join(".");
}

export function decryptSecret(encrypted: string): string {
  const [ivValue, tagValue, ciphertextValue] = encrypted.split(".");
  if (!ivValue || !tagValue || ciphertextValue === undefined) {
    throw new ApiError("A saved courier credential is invalid. Replace it in settings.", 500);
  }

  const key = getEncryptionKey();
  try {
    const decipher = createDecipheriv(
      "aes-256-gcm",
      key,
      Buffer.from(ivValue, "base64"),
    );
    decipher.setAuthTag(Buffer.from(tagValue, "base64"));
    return Buffer.concat([
      decipher.update(Buffer.from(ciphertextValue, "base64")),
      decipher.final(),
    ]).toString("utf8");
  } catch {
    throw new ApiError(
      "A saved courier credential could not be decrypted. Replace it in settings.",
      500,
    );
  }
}

export function maskSecret(secret: string | null): string | null {
  return secret ? `****${secret.slice(-4)}` : null;
}
