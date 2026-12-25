import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CONFIRM_TOOLS } from "./types";

describe("Truzo Assist confirmation boundary", () => {
  it("keeps confirmed actions out of the chat tools", () => {
    const tools = readFileSync(new URL("./tools.ts", import.meta.url), "utf8");
    expect(tools).not.toMatch(/from "@\/lib\/assist\/execute"/);
    expect(tools).not.toMatch(/siteVisit\.create|dealClaim\.create|loanApplication\.create/);
    const execute = readFileSync(new URL("./execute.ts", import.meta.url), "utf8");
    expect(execute).toContain("export async function executePending");
    for (const name of CONFIRM_TOOLS) {
      expect(tools).toContain(`export async function ${name}`);
      expect(tools).toContain("proposeAction");
    }
  });
});
