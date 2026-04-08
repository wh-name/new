import { NextResponse } from "next/server";
import { listModels } from "@/lib/ollama";

export const runtime = "nodejs";

export async function GET() {
  try {
    const data = await listModels();
    return NextResponse.json(data);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json(
      {
        error: "Cannot reach Ollama",
        detail: message,
        hint: "Run `ollama serve` to start the local model server.",
      },
      { status: 502 }
    );
  }
}
