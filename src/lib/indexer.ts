import { createHash } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import ignore from "ignore";
import { isGitRepository, listTrackedFiles, readGitFile, resolveRef } from "./git";
import type { IndexedFile } from "./types";

const DEFAULT_IGNORES = [
  ".git/**", "node_modules/**", ".next/**", "dist/**", "build/**", "coverage/**",
  "vendor/**", ".venv/**", "__pycache__/**", "*.min.js", "*.map", "*.lock",
];
const MAX_TEXT_BYTES = 2 * 1024 * 1024;

async function walk(root: string, current = root): Promise<string[]> {
  const entries = await readdir(current, { withFileTypes: true });
  const results = await Promise.all(entries.map(async (entry) => {
    const full = path.join(current, entry.name);
    const relative = path.relative(root, full).replaceAll("\\", "/");
    if (entry.isDirectory()) return walk(root, full);
    return entry.isFile() ? [relative] : [];
  }));
  return results.flat();
}

function toIndexedFile(filePath: string, data: Buffer): IndexedFile {
  const binary = data.subarray(0, 8000).includes(0);
  const content = !binary && data.length <= MAX_TEXT_BYTES ? data.toString("utf8") : undefined;
  return {
    path: filePath,
    size: data.length,
    hash: createHash("sha256").update(data).digest("hex"),
    binary,
    content,
    lines: content ? content.split(/\r?\n/).length : 0,
  };
}

export async function indexRepository(root: string, requestedRef?: string, exclusions: string[] = []) {
  const gitRepo = await isGitRepository(root);
  const ref = gitRepo ? await resolveRef(root, requestedRef) : "WORKTREE";
  const matcher = ignore().add(DEFAULT_IGNORES).add(exclusions);
  const candidates = gitRepo ? await listTrackedFiles(root, ref) : await walk(root);
  const selected = candidates.filter((file) => !matcher.ignores(file));

  const files = new Map<string, IndexedFile>();
  const batchSize = 48;
  for (let index = 0; index < selected.length; index += batchSize) {
    const batch = selected.slice(index, index + batchSize);
    const indexed = await Promise.all(batch.map(async (file) => {
      try {
        const data = gitRepo ? await readGitFile(root, ref, file) : await readFile(path.join(root, file));
        return toIndexedFile(file, data);
      } catch {
        return null;
      }
    }));
    for (const file of indexed) if (file) files.set(file.path, file);
  }
  return { files, ref, gitRepo };
}
