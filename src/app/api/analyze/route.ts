import { NextResponse } from "next/server";
import { z } from "zod";
import { analyzeRepositories } from "@/lib/analyzer";
import { getDb } from "@/lib/db";
import { redactSecrets, validateLocalRepository } from "@/lib/security";

export const runtime = "nodejs";

const schema = z.object({
  name: z.string().trim().max(100).optional(),
  pathA: z.string().min(1),
  pathB: z.string().min(1),
  refA: z.string().max(200).optional(),
  refB: z.string().max(200).optional(),
  exclusions: z.array(z.string().max(300)).max(100).optional(),
  persist: z.boolean().optional(),
});

export async function POST(request: Request) {
  try {
    const input = schema.parse(await request.json());
    const [pathA, pathB] = await Promise.all([
      validateLocalRepository(input.pathA),
      validateLocalRepository(input.pathB),
    ]);
    const result = await analyzeRepositories({ ...input, pathA, pathB });
    if (input.persist) {
      try {
        await getDb().comparison.create({
          data: {
            id: result.id, name: result.name, sourceA: result.sourceA.path, sourceB: result.sourceB.path,
            refA: result.sourceA.ref, refB: result.sourceB.ref, summaryJson: JSON.stringify(result),
          },
        });
      } catch {
        result.warnings.push("Analysis completed, but SQLite persistence is unavailable. Run the Prisma migration.");
      }
    }
    return NextResponse.json(result);
  } catch (error) {
    const message = error instanceof Error ? redactSecrets(error.message) : "Analysis failed.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
