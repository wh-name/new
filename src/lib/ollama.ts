/**
 * 服务端专用：对 Ollama HTTP API 的薄封装。
 * 浏览器端不要直接引用此文件（Node-only fetch stream 处理）。
 */

const OLLAMA_BASE = process.env.OLLAMA_BASE_URL ?? "http://localhost:11434";

export async function listModels() {
  const res = await fetch(`${OLLAMA_BASE}/api/tags`);
  if (!res.ok) throw new Error(`Ollama /api/tags failed: ${res.status}`);
  return res.json();
}

/**
 * 以流式方式向 Ollama 发请求，返回原始 ReadableStream<Uint8Array>。
 * 调用方负责把 stream 传给 Response 构造函数。
 */
export async function chatStream(body: {
  model: string;
  messages: { role: string; content: string }[];
  temperature?: number;
}): Promise<ReadableStream<Uint8Array>> {
  const res = await fetch(`${OLLAMA_BASE}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...body, stream: true }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Ollama error ${res.status}: ${text}`);
  }

  if (!res.body) throw new Error("Ollama returned no body");

  /**
   * Ollama 流式响应是 NDJSON（每行一个 JSON 对象），需要把它转换成
   * 浏览器 AI SDK 期望的纯文本增量流（每个 chunk 是 assistant 的文字片段）。
   */
  const decoder = new TextDecoder();
  const encoder = new TextEncoder();

  const transform = new TransformStream<Uint8Array, Uint8Array>({
    transform(chunk, controller) {
      const text = decoder.decode(chunk, { stream: true });
      for (const line of text.split("\n")) {
        const trimmed = line.trim();
        if (!trimmed) continue;
        try {
          const json = JSON.parse(trimmed);
          const delta: string = json?.message?.content ?? "";
          if (delta) controller.enqueue(encoder.encode(delta));
          if (json?.done) controller.terminate();
        } catch {
          // 忽略解析失败的行
        }
      }
    },
  });

  return res.body.pipeThrough(transform);
}
