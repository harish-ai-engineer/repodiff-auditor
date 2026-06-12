import { describe, expect, it } from "vitest";
import { detectVersions } from "./manifests";
import type { IndexedFile } from "./types";

describe("detectVersions", () => {
  it("reads package.json versions and dependencies", () => {
    const content = JSON.stringify({ version: "2.3.4", dependencies: { react: "^19" } });
    const files = new Map<string, IndexedFile>([["package.json", {
      path: "package.json", content, hash: "x", size: content.length, binary: false, lines: 1,
    }]]);
    expect(detectVersions(files)[0]).toMatchObject({ version: "2.3.4", dependencies: { react: "^19" } });
  });
});
