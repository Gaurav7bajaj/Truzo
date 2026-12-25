import { createCipheriv, createDecipheriv, createHmac, randomBytes, scryptSync } from "node:crypto";

function secret(): string {
  const value = process.env.AUTH_SECRET ?? process.env.NEXTAUTH_SECRET;
  if (!value) throw new Error("AUTH_SECRET is required for partner document encryption.");
  return value;
}

function key(): Buffer {
  return scryptSync(secret(), "truzo-partner-kyc", 32);
}

export function encryptSecret(plain: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(), iv);
  const encrypted = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, encrypted]).toString("base64");
}

export function decryptSecret(payload: string): string {
  const buffer = Buffer.from(payload, "base64");
  const iv = buffer.subarray(0, 12);
  const tag = buffer.subarray(12, 28);
  const data = buffer.subarray(28);
  const decipher = createDecipheriv("aes-256-gcm", key(), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8");
}

export function signFileToken(documentId: string, actorId: string, expiresAt: number): string {
  const body = `${documentId}.${actorId}.${expiresAt}`;
  const sig = createHmac("sha256", secret()).update(body).digest("base64url");
  return `${body}.${sig}`;
}

export function readFileToken(token: string): { documentId: string; actorId: string; expiresAt: number } | null {
  const parts = token.split(".");
  if (parts.length !== 4) return null;
  const [documentId, actorId, expiresRaw, sig] = parts;
  const expiresAt = Number(expiresRaw);
  if (!documentId || !actorId || !Number.isFinite(expiresAt) || expiresAt < Date.now()) return null;
  const expected = createHmac("sha256", secret()).update(`${documentId}.${actorId}.${expiresAt}`).digest("base64url");
  if (expected !== sig) return null;
  return { documentId, actorId, expiresAt };
}
