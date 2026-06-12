import path from "node:path";
import ts from "typescript";
import type { ImportEdge, IndexedFile } from "./types";

const extensions = ["", ".ts", ".tsx", ".js", ".jsx", ".mts", ".cts", "/index.ts", "/index.tsx", "/index.js"];

function resolveImport(from: string, specifier: string, files: Map<string, IndexedFile>) {
  if (!specifier.startsWith(".")) return undefined;
  const base = path.posix.normalize(path.posix.join(path.posix.dirname(from), specifier));
  return extensions.map((suffix) => `${base}${suffix}`).find((candidate) => files.has(candidate));
}

export function buildImportGraph(files: Map<string, IndexedFile>): ImportEdge[] {
  const edges: ImportEdge[] = [];
  for (const file of files.values()) {
    if (!file.content || !/\.[cm]?[jt]sx?$/.test(file.path)) continue;
    const source = ts.createSourceFile(file.path, file.content, ts.ScriptTarget.Latest, true);
    const add = (node: ts.Node, specifier: string, kind: ImportEdge["kind"]) => {
      const line = source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1;
      edges.push({ from: file.path, specifier, resolved: resolveImport(file.path, specifier, files), line, kind });
    };
    const visit = (node: ts.Node) => {
      if (ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier)) add(node, node.moduleSpecifier.text, "import");
      if (ts.isCallExpression(node) && node.arguments.length && ts.isStringLiteral(node.arguments[0])) {
        if (ts.isIdentifier(node.expression) && node.expression.text === "require") add(node, node.arguments[0].text, "require");
        if (node.expression.kind === ts.SyntaxKind.ImportKeyword) add(node, node.arguments[0].text, "dynamic");
      }
      ts.forEachChild(node, visit);
    };
    visit(source);
  }
  return edges;
}
