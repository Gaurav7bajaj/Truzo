import { connection } from "next/server";

export async function requestNow(): Promise<number> {
  await connection();
  return Date.now();
}
