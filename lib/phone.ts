/** Email stays lowercase. Phones become +91 and the last 10 digits. */
export function normalizeIdentifier(input: string): string {
  const trimmed = input.trim().toLowerCase();
  if (trimmed.includes("@")) return trimmed;
  const digits = trimmed.replace(/\D/g, "");
  const local = digits.slice(-10);
  return `+91${local}`;
}
