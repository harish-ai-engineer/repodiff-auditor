import { NextResponse } from "next/server";
import { z } from "zod";
import { toMarkdown } from "@/lib/report";
import type { ComparisonResult } from "@/lib/types";

const schema = z.object({
  format: z.enum(["markdown", "json", "html"]),
  comparison: z.custom<ComparisonResult>(),
});

function escapeHtml(value: string) {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

export async function POST(request: Request) {
  try {
    const { format, comparison } = schema.parse(await request.json());
    const markdown = toMarkdown(comparison);
    const content = format === "json"
      ? JSON.stringify(comparison, null, 2)
      : format === "html"
        ? `<!doctype html><html><head><meta charset="utf-8"><title>${escapeHtml(comparison.name)}</title><style>body{font:15px/1.6 system-ui;max-width:960px;margin:40px auto;padding:0 24px;color:#172033}pre{white-space:pre-wrap;background:#f4f6f8;padding:24px;border-radius:12px}</style></head><body><pre>${escapeHtml(markdown)}</pre></body></html>`
        : markdown;
    const extension = format === "markdown" ? "md" : format;
    return new NextResponse(content, {
      headers: {
        "content-type": format === "json" ? "application/json" : format === "html" ? "text/html" : "text/markdown",
        "content-disposition": `attachment; filename="repodiff-report.${extension}"`,
      },
    });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Report failed." }, { status: 400 });
  }
}
