import type { IndexedFile, LicenseFinding } from "./types";

const signatures: Array<[string, RegExp]> = [
  ["MIT", /permission is hereby granted, free of charge/i],
  ["Apache-2.0", /apache license\s+version 2\.0/i],
  ["AGPL", /gnu affero general public license/i],
  ["GPL", /gnu general public license/i],
  ["BSD", /redistribution and use in source and binary forms/i],
  ["Commercial/Custom", /(proprietary|commercial license|all rights reserved)/i],
];

export function classifyLicenseText(content: string): { license: string; confidence: "high" | "medium" | "low" } {
  for (const [license, pattern] of signatures) {
    if (pattern.test(content)) return { license, confidence: "high" };
  }
  return { license: "Unknown", confidence: "low" };
}

export function scanLicenses(files: Map<string, IndexedFile>): LicenseFinding[] {
  const findings: LicenseFinding[] = [];
  for (const file of files.values()) {
    if (!file.content) continue;
    const basename = file.path.split("/").at(-1) ?? "";
    const isLicenseFile = /^(license|copying|notice)(\..*)?$/i.test(basename);
    const header = file.content.split(/\r?\n/).slice(0, 35).join("\n");
    const classified = classifyLicenseText(isLicenseFile ? file.content : header);
    if (isLicenseFile || classified.license !== "Unknown") {
      findings.push({
        path: file.path,
        ...classified,
        reason: isLicenseFile ? "Repository license document" : "License or copyright header",
      });
    }
  }
  return findings;
}
