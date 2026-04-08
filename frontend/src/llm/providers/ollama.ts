import type { LLMProvider, ChatMessage, StreamCallbacks } from "../types";

/**
 * Ollama provider — talks to a locally-running Ollama server
 * (default http://localhost:11434).
 *
 * Setup:
 *   1. Install Ollama: https://ollama.com
 *   2. Pull a model: `ollama pull qwen2.5:0.5b`
 *   3. Ollama starts its server automatically.
 *
 * The browser sends fetch() requests to the Ollama REST API.
 * Ollama must have CORS enabled or be proxied via Vite dev server.
 */
export class OllamaProvider implements LLMProvider {
  readonly name = "Ollama (local server)";
  private baseUrl: string;
  private modelName = "";
  private abortController: AbortController | null = null;

  constructor(baseUrl?: string) {
    // In dev mode, use the Vite proxy to avoid CORS issues.
    // In production, default to localhost:11434.
    this.baseUrl = (
      baseUrl ?? (import.meta.env.DEV ? "" : "http://localhost:11434")
    ).replace(/\/$/, "");
  }

  async init(modelId: string, onProgress?: (p: number) => void): Promise<void> {
    this.modelName = modelId;
    onProgress?.(10);

    const res = await fetch(`${this.baseUrl}/api/show`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: modelId }),
    });

    if (!res.ok) {
      throw new Error(
        `Model "${modelId}" not found. Run: ollama pull ${modelId}`
      );
    }
    onProgress?.(100);
  }

  async chat(messages: ChatMessage[], callbacks?: StreamCallbacks): Promise<string> {
    this.abortController = new AbortController();
    let fullText = "";

    try {
      const res = await fetch(`${this.baseUrl}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: this.modelName,
          messages,
          stream: true,
        }),
        signal: this.abortController.signal,
      });

      if (!res.ok || !res.body) {
        throw new Error(`Ollama returned ${res.status}: ${await res.text()}`);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const text = decoder.decode(value, { stream: true });
        for (const line of text.split("\n").filter(Boolean)) {
          try {
            const json = JSON.parse(line);
            const token = json.message?.content ?? "";
            fullText += token;
            callbacks?.onToken?.(token);
          } catch {
            // partial JSON line, ignore
          }
        }
      }

      callbacks?.onDone?.(fullText);
    } catch (err) {
      if ((err as Error).name === "AbortError") {
        callbacks?.onDone?.(fullText);
        return fullText;
      }
      const error = err instanceof Error ? err : new Error(String(err));
      callbacks?.onError?.(error);
      throw error;
    }

    return fullText;
  }

  abort(): void {
    this.abortController?.abort();
  }

  async destroy(): Promise<void> {
    this.abort();
  }
}
