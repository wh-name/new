import { CreateMLCEngine, MLCEngine } from "@mlc-ai/web-llm";
import type { LLMProvider, ChatMessage, StreamCallbacks } from "../types";

/**
 * WebLLM provider — runs LLMs entirely inside the browser via WebGPU.
 * No server required; models are cached in IndexedDB after first download.
 *
 * Recommended models (small & fast for demos):
 *   - "SmolLM2-360M-Instruct-q4f16_1-MLC"
 *   - "Qwen2.5-0.5B-Instruct-q4f16_1-MLC"
 *   - "Llama-3.2-1B-Instruct-q4f16_1-MLC"
 */
export class WebLLMProvider implements LLMProvider {
  readonly name = "WebLLM (in-browser, WebGPU)";
  private engine: MLCEngine | null = null;
  private abortController: AbortController | null = null;

  async init(modelId: string, onProgress?: (p: number) => void): Promise<void> {
    this.engine = await CreateMLCEngine(modelId, {
      initProgressCallback: (report) => {
        onProgress?.(Math.round(report.progress * 100));
      },
    });
  }

  async chat(messages: ChatMessage[], callbacks?: StreamCallbacks): Promise<string> {
    if (!this.engine) throw new Error("WebLLM engine not initialized");

    this.abortController = new AbortController();
    let fullText = "";

    try {
      const asyncGenerator = await this.engine.chat.completions.create({
        messages,
        stream: true,
        temperature: 0.7,
        max_tokens: 1024,
      });

      for await (const chunk of asyncGenerator) {
        if (this.abortController.signal.aborted) break;
        const delta = chunk.choices[0]?.delta?.content ?? "";
        fullText += delta;
        callbacks?.onToken?.(delta);
      }

      callbacks?.onDone?.(fullText);
    } catch (err) {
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
    this.engine = null;
  }
}
