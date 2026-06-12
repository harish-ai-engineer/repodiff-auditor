import { NextResponse } from "next/server";
import { z } from "zod";
import { answerQuestion } from "@/lib/query";
import type { ComparisonResult } from "@/lib/types";

const schema = z.object({
  question: z.string().trim().min(3).max(1000),
  comparison: z.custom<ComparisonResult>(),
});

export async function POST(request: Request) {
  try {
    const input = schema.parse(await request.json());
    return NextResponse.json(answerQuestion(input.comparison, input.question));
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Question failed." }, { status: 400 });
  }
}
