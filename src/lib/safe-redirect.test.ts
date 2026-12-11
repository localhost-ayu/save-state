import { describe, expect, it } from "vitest";
import { safeRedirect } from "./safe-redirect";

const base = "https://app.test";

describe("safeRedirect", () => {
  it("keeps same-site paths", () => {
    expect(safeRedirect("/timeline?year=2026", base).href).toBe("https://app.test/timeline?year=2026");
  });

  it.each([
    null,
    "",
    "timeline",
    "//evil.com",
    "/\\evil.com",
    "/\\/evil.com",
    "javascript:alert(1)",
    "https://evil.com",
  ])("falls back for %s", (next) => {
    expect(safeRedirect(next, base).href).toBe("https://app.test/library");
  });
});
