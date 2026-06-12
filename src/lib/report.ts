import type { ComparisonResult } from "./types";

export function toMarkdown(result: ComparisonResult): string {
  const changed = result.changes.filter((change) => change.status !== "identical");
  return `# RepoDiff Auditor Report: ${result.name}

Generated: ${result.createdAt}

## Executive summary

- Repository A: \`${result.sourceA.path}\` at \`${result.sourceA.ref}\`
- Repository B: \`${result.sourceB.path}\` at \`${result.sourceB.ref}\`
- Byte-identical files: ${result.stats.identical} (${result.stats.identicalPercent}%)
- Overall line similarity: ${result.stats.lineSimilarityPercent}%
- Added / deleted / modified: ${result.stats.added} / ${result.stats.deleted} / ${result.stats.modified}

## Feature matrix

| Category | Feature | Availability | Evidence |
|---|---|---|---|
${result.features.map((feature) => `| ${feature.category} | ${feature.name} | ${feature.side} | ${feature.files.slice(0, 3).join(", ")} |`).join("\n")}

## Changed files

| Status | Path | + | - | Similarity |
|---|---|---:|---:|---:|
${changed.map((change) => `| ${change.status} | \`${change.path}\` | ${change.addedLines} | ${change.removedLines} | ${change.similarity}% |`).join("\n")}

## License classification

${[...result.licenses.a, ...result.licenses.b].map((finding) => `- **${finding.license}** — \`${finding.path}\` (${finding.confidence})`).join("\n") || "- No conclusive license text found."}

> This is technical analysis, not legal advice.

## Verification checklist

- [ ] Review modified file diffs
- [ ] Run dependency installation
- [ ] Run type checking and build
- [ ] Run unit and integration tests
- [ ] Validate migrations and environment variables
- [ ] Confirm attribution and license obligations
`;
}
