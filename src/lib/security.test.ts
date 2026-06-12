import { describe, expect, it } from "vitest";
import { redactSecrets, safeRelativePath } from "./security";

describe("path and secret safety", () => {
  it("rejects traversal", () => {
    expect(() => safeRelativePath("../secret")).toThrow("Unsafe relative path");
  });

  it("redacts tokens", () => {
    expect(redactSecrets("token=super-secret")).not.toContain("super-secret");
  });
});
