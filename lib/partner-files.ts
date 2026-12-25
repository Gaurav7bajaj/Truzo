import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { decryptSecret, encryptSecret } from "@/lib/partner-crypto";

const ROOT = path.join(process.cwd(), "storage", "partner");

export async function storePrivateFile(brokerId: string, kind: string, bytes: Buffer): Promise<string> {
  const dir = path.join(ROOT, brokerId);
  await mkdir(dir, { recursive: true });
  const storageKey = `${brokerId}/${kind}-${Date.now()}.bin`;
  await writeFile(path.join(ROOT, storageKey), encryptSecret(bytes.toString("base64")), "utf8");
  return storageKey;
}

export async function readPrivateFile(storageKey: string): Promise<Buffer> {
  const encrypted = await readFile(path.join(ROOT, storageKey), "utf8");
  return Buffer.from(decryptSecret(encrypted), "base64");
}
