import path from "node:path";
import { realpath, stat } from "node:fs/promises";

const SECRET_PATTERN = /(token|secret|password|authorization|api[-_]?key)=?([^&\s]*)/gi;

export function redactSecrets(value: string): string {
  return value
    .replace(SECRET_PATTERN, "$1=[REDACTED]")
    .replace(/(https?:\/\/)[^/@\s]+@/g, "$1[REDACTED]@");
}

export async function validateLocalRepository(input: string): Promise<string> {
  if (!input || input.includes("\0")) throw new Error("A repository path is required.");
  const resolved = await realpath(path.resolve(input));
  const info = await stat(resolved);
  if (!info.isDirectory()) throw new Error("Repository source must be a directory.");

  const configured = process.env.REPODIFF_ALLOWED_ROOTS?.split(path.delimiter).filter(Boolean);
  const roots = configured?.length
    ? await Promise.all(configured.map((root) => realpath(path.resolve(root))))
    : [await realpath(process.cwd()), path.parse(resolved).root];

  const allowed = roots.some((root) => {
    const relative = path.relative(root, resolved);
    return relative === "" || (!relative.startsWith("..") && !path.isAbsolute(relative));
  });
  if (!allowed) throw new Error("Repository path is outside the configured allowed roots.");
  return resolved;
}

export function safeRelativePath(value: string): string {
  const normalized = value.replaceAll("\\", "/").replace(/^\/+/, "");
  if (!normalized || normalized.split("/").includes("..")) throw new Error("Unsafe relative path.");
  return normalized;
}
