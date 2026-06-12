import type { ComparisonResult, EvidenceAnswer } from "./types";

function lineFor(content: string | undefined, needle: string): number | undefined {
  if (!content) return undefined;
  const index = content.toLowerCase().split(/\r?\n/).findIndex((line) => line.includes(needle.toLowerCase()));
  return index >= 0 ? index + 1 : undefined;
}

export function answerQuestion(result: ComparisonResult, question: string): EvidenceAnswer {
  const q = question.toLowerCase();
  if (q.includes("exact cop") || q.includes("identical") || q.includes("percentage")) {
    const exact = result.changes.filter((change) => change.status === "identical");
    return {
      summary: `${exact.length} files are byte-identical (${result.stats.identicalPercent}% by file; ${result.stats.lineSimilarityPercent}% line similarity overall).`,
      confidence: "high",
      items: exact.slice(0, 20).map((change) => ({
        priority: "info", path: change.path, reason: "SHA-256 hashes match exactly.",
        action: "KEEP WITH ATTRIBUTION where the applicable license requires it.", source: "SHA-256 content hash",
      })),
    };
  }
  if (q.includes("license") || q.includes("copyright")) {
    const findings = [...result.licenses.a, ...result.licenses.b];
    return {
      summary: `Found ${findings.length} license boundaries or file-level notices. Copyright ownership and reuse permission are separate questions.`,
      confidence: findings.length ? "high" : "low",
      items: findings.map((finding) => ({
        priority: finding.license.includes("Commercial") ? "high" : "medium", path: finding.path,
        line: 1, reason: `${finding.license}: ${finding.reason}`, action: finding.license.includes("Commercial") ? "REVIEW LICENSE" : "KEEP WITH ATTRIBUTION",
        source: "License text signature",
      })),
    };
  }
  if (q.includes("remove") || q.includes("break") || q.includes("depend")) {
    const target = result.changes.find((change) => q.includes(change.path.toLowerCase()))?.path;
    const edges = [...result.imports.a, ...result.imports.b].filter((edge) => !target || edge.resolved === target || edge.specifier.includes(target));
    return {
      summary: target ? `${edges.length} direct import edges reference ${target}. Transitive impact should be reviewed before removal.` : `Found ${result.imports.a.length + result.imports.b.length} import edges; include a file path in the question to narrow the impact report.`,
      confidence: target ? "high" : "medium",
      items: edges.slice(0, 30).map((edge) => ({
        priority: "high", path: edge.from, line: edge.line, symbol: edge.specifier,
        reason: `Direct ${edge.kind} dependency on ${edge.resolved ?? edge.specifier}.`,
        action: "REPLACE or remove this import, then run build and tests.", source: "TypeScript AST",
      })),
    };
  }
  if (q.includes("feature") || q.includes("added") || q.includes("missing")) {
    const onlyB = result.features.filter((feature) => feature.side === "B");
    return {
      summary: `${onlyB.length} feature groups appear only in Repository B; ${result.stats.added} files were added.`,
      confidence: "medium",
      items: onlyB.flatMap((feature) => feature.files.slice(0, 4).map((path) => ({
        priority: "medium" as const, path, reason: `${feature.category} signal appears only in Repository B.`,
        action: "Review the entrypoint and associated tests before porting.", source: "Feature path classifier",
      }))),
    };
  }
  const changed = result.changes.filter((change) => change.status !== "identical").slice(0, 20);
  return {
    summary: `${result.stats.added} added, ${result.stats.deleted} deleted, and ${result.stats.modified} modified files. Showing the highest-signal changed files.`,
    confidence: "high",
    items: changed.map((change) => ({
      priority: change.status === "deleted" ? "high" : "medium", path: change.path,
      line: lineFor(change.contentB ?? change.contentA, q.split(/\s+/).find((word) => word.length > 4) ?? ""),
      reason: `${change.status} with ${change.addedLines} additions and ${change.removedLines} removals.`,
      action: change.status === "deleted" ? "Confirm dependents before removal." : "Review the line diff and associated tests.",
      source: "File hash and line diff",
    })),
  };
}
