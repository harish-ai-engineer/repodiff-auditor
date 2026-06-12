export type ChangeStatus = "added" | "deleted" | "modified" | "identical";

export interface IndexedFile {
  path: string;
  size: number;
  hash: string;
  binary: boolean;
  content?: string;
  lines: number;
}

export interface FileChange {
  path: string;
  status: ChangeStatus;
  hashA?: string;
  hashB?: string;
  linesA: number;
  linesB: number;
  addedLines: number;
  removedLines: number;
  similarity: number;
  contentA?: string;
  contentB?: string;
}

export interface LicenseFinding {
  path: string;
  license: string;
  confidence: "high" | "medium" | "low";
  reason: string;
}

export interface ImportEdge {
  from: string;
  specifier: string;
  resolved?: string;
  line: number;
  kind: "import" | "require" | "dynamic";
}

export interface VersionFinding {
  path: string;
  ecosystem: string;
  version?: string;
  dependencies: Record<string, string>;
}

export interface FeatureFinding {
  category: string;
  name: string;
  side: "A" | "B" | "both";
  files: string[];
  confidence: number;
}

export interface ComparisonResult {
  id: string;
  name: string;
  createdAt: string;
  sourceA: { path: string; ref: string; files: number };
  sourceB: { path: string; ref: string; files: number };
  stats: {
    added: number;
    deleted: number;
    modified: number;
    identical: number;
    identicalPercent: number;
    lineSimilarityPercent: number;
  };
  changes: FileChange[];
  versions: { a: VersionFinding[]; b: VersionFinding[] };
  licenses: { a: LicenseFinding[]; b: LicenseFinding[] };
  imports: { a: ImportEdge[]; b: ImportEdge[] };
  features: FeatureFinding[];
  warnings: string[];
}

export interface EvidenceAnswer {
  summary: string;
  confidence: "high" | "medium" | "low";
  items: Array<{
    priority: "critical" | "high" | "medium" | "low" | "info";
    path: string;
    line?: number;
    symbol?: string;
    reason: string;
    action: string;
    source: string;
  }>;
}
