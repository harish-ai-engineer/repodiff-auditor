import { parse as parseToml } from "smol-toml";
import type { IndexedFile, VersionFinding } from "./types";

function stringRecord(value: unknown): Record<string, string> {
  if (!value || typeof value !== "object") return {};
  return Object.fromEntries(Object.entries(value).filter((entry): entry is [string, string] => typeof entry[1] === "string"));
}

export function detectVersions(files: Map<string, IndexedFile>): VersionFinding[] {
  const findings: VersionFinding[] = [];
  for (const file of files.values()) {
    if (!file.content) continue;
    try {
      if (file.path.endsWith("package.json")) {
        const data = JSON.parse(file.content) as Record<string, unknown>;
        findings.push({
          path: file.path,
          ecosystem: "npm",
          version: typeof data.version === "string" ? data.version : undefined,
          dependencies: { ...stringRecord(data.dependencies), ...stringRecord(data.devDependencies) },
        });
      } else if (file.path.endsWith("pyproject.toml")) {
        const data = parseToml(file.content) as Record<string, unknown>;
        const project = data.project as Record<string, unknown> | undefined;
        const poetry = (data.tool as Record<string, unknown> | undefined)?.poetry as Record<string, unknown> | undefined;
        findings.push({
          path: file.path,
          ecosystem: "python",
          version: String(project?.version ?? poetry?.version ?? "") || undefined,
          dependencies: stringRecord(poetry?.dependencies),
        });
      } else if (file.path.endsWith("Cargo.toml")) {
        const data = parseToml(file.content) as Record<string, unknown>;
        const pkg = data.package as Record<string, unknown> | undefined;
        findings.push({
          path: file.path,
          ecosystem: "cargo",
          version: typeof pkg?.version === "string" ? pkg.version : undefined,
          dependencies: stringRecord(data.dependencies),
        });
      }
    } catch {
      // Malformed manifests are untrusted input and are skipped.
    }
  }
  return findings;
}
