import { describe, expect, it } from "vitest";
import { buildImportGraph } from "./imports";
import type { IndexedFile } from "./types";

const file = (path: string, content: string): IndexedFile => ({
  path, content, size: content.length, hash: path, binary: false, lines: content.split("\n").length,
});

describe("buildImportGraph", () => {
  it("records exact import lines and resolves local modules", () => {
    const files = new Map([
      ["src/a.ts", file("src/a.ts", "\nimport { b } from './b';\nexport { b };")],
      ["src/b.ts", file("src/b.ts", "export const b = 1;")],
    ]);
    expect(buildImportGraph(files)[0]).toMatchObject({ from: "src/a.ts", resolved: "src/b.ts", line: 2 });
  });
});
