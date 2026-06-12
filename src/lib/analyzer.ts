import { randomUUID } from "node:crypto";
import { diffLines } from "diff";
import { indexRepository } from "./indexer";
import { buildImportGraph } from "./imports";
import { scanLicenses } from "./licenses";
import { detectVersions } from "./manifests";
import type { ComparisonResult, FeatureFinding, FileChange, IndexedFile } from "./types";

function compareFile(path: string, a?: IndexedFile, b?: IndexedFile): FileChange {
  if (!a) return { path, status: "added", hashB: b?.hash, linesA: 0, linesB: b?.lines ?? 0, addedLines: b?.lines ?? 0, removedLines: 0, similarity: 0, contentB: b?.content };
  if (!b) return { path, status: "deleted", hashA: a.hash, linesA: a.lines, linesB: 0, addedLines: 0, removedLines: a.lines, similarity: 0, contentA: a.content };
  if (a.hash === b.hash) return { path, status: "identical", hashA: a.hash, hashB: b.hash, linesA: a.lines, linesB: b.lines, addedLines: 0, removedLines: 0, similarity: 100, contentA: a.content, contentB: b.content };
  if (a.binary || b.binary || a.content === undefined || b.content === undefined) {
    return { path, status: "modified", hashA: a.hash, hashB: b.hash, linesA: a.lines, linesB: b.lines, addedLines: 0, removedLines: 0, similarity: 0 };
  }
  let addedLines = 0;
  let removedLines = 0;
  let unchanged = 0;
  for (const part of diffLines(a.content, b.content)) {
    const count = part.count ?? 0;
    if (part.added) addedLines += count;
    else if (part.removed) removedLines += count;
    else unchanged += count;
  }
  const denominator = Math.max(a.lines, b.lines, 1);
  return {
    path, status: "modified", hashA: a.hash, hashB: b.hash,
    linesA: a.lines, linesB: b.lines, addedLines, removedLines,
    similarity: Math.max(0, Math.round((unchanged / denominator) * 100)),
    contentA: a.content, contentB: b.content,
  };
}

const featureRules: Array<[string, string, RegExp]> = [
  ["Authentication", "authentication", /(auth|login|session|oauth|jwt)/i],
  ["Billing", "billing", /(billing|stripe|invoice|subscription|checkout)/i],
  ["API", "api-routes", /(^|\/)(api|routes?|controllers?)(\/|\.|$)/i],
  ["Workers", "background-workers", /(worker|processor|job|task)/i],
  ["Queues", "queues", /(queue|bullmq|rabbitmq|kafka)/i],
  ["Storage", "storage", /(storage|blob|s3|upload)/i],
  ["Database", "database", /(database|prisma|models?|migrations?|repository)/i],
  ["Infrastructure", "infrastructure", /(docker|terraform|kubernetes|helm|infra)/i],
  ["UI", "user-interface", /\.(tsx|jsx|vue|svelte|css)$/i],
];

function detectFeatures(a: Map<string, IndexedFile>, b: Map<string, IndexedFile>): FeatureFinding[] {
  return featureRules.map(([category, name, pattern]) => {
    const filesA = [...a.keys()].filter((file) => pattern.test(file));
    const filesB = [...b.keys()].filter((file) => pattern.test(file));
    if (!filesA.length && !filesB.length) return null;
    const side = filesA.length && filesB.length ? "both" : filesA.length ? "A" : "B";
    return { category, name, side, files: [...new Set([...filesA, ...filesB])].slice(0, 12), confidence: 0.78 } satisfies FeatureFinding;
  }).filter((value): value is FeatureFinding => value !== null);
}

export async function analyzeRepositories(input: {
  name?: string; pathA: string; pathB: string; refA?: string; refB?: string; exclusions?: string[];
}): Promise<ComparisonResult> {
  const [a, b] = await Promise.all([
    indexRepository(input.pathA, input.refA, input.exclusions),
    indexRepository(input.pathB, input.refB, input.exclusions),
  ]);
  const paths = [...new Set([...a.files.keys(), ...b.files.keys()])].sort();
  const changes = paths.map((file) => compareFile(file, a.files.get(file), b.files.get(file)));
  const count = (status: FileChange["status"]) => changes.filter((change) => change.status === status).length;
  const totalLines = changes.reduce((sum, change) => sum + Math.max(change.linesA, change.linesB), 0);
  const matchingLines = changes.reduce((sum, change) => sum + Math.round(Math.max(change.linesA, change.linesB) * change.similarity / 100), 0);
  return {
    id: randomUUID(),
    name: input.name || "Untitled comparison",
    createdAt: new Date().toISOString(),
    sourceA: { path: input.pathA, ref: a.ref, files: a.files.size },
    sourceB: { path: input.pathB, ref: b.ref, files: b.files.size },
    stats: {
      added: count("added"), deleted: count("deleted"), modified: count("modified"), identical: count("identical"),
      identicalPercent: paths.length ? Math.round((count("identical") / paths.length) * 1000) / 10 : 100,
      lineSimilarityPercent: totalLines ? Math.round((matchingLines / totalLines) * 1000) / 10 : 100,
    },
    changes,
    versions: { a: detectVersions(a.files), b: detectVersions(b.files) },
    licenses: { a: scanLicenses(a.files), b: scanLicenses(b.files) },
    imports: { a: buildImportGraph(a.files), b: buildImportGraph(b.files) },
    features: detectFeatures(a.files, b.files),
    warnings: [
      "License findings are technical signals, not legal advice.",
      ...(a.gitRepo && b.gitRepo ? [] : ["At least one source is not a Git repository; comparison uses its working tree."]),
    ],
  };
}
