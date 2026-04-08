import { NextRequest, NextResponse } from "next/server";
import { chatStream } from "@/lib/ollama";
import type { ChatRequestBody } from "@/types";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  let body: ChatRequestBody;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { messages, model, temperature = 0.7 } = body;

  if (!model || !messages?.length) {
    return NextResponse.json(
      { error: "model and messages are required" },
      { status: 400 }
    );
  }

  try {
    const stream = await chatStream({ model, messages, temperature });
    return new Response(stream, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Transfer-Encoding": "chunked",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    // 常见原因：Ollama 未启动，或模型未下载
    return NextResponse.json(
      {
        error: "Failed to connect to Ollama",
        detail: message,
        hint: "Make sure Ollama is running (`ollama serve`) and the model is pulled (`ollama pull <model>`).",
      },
      { status: 502 }
    );
  }
}
