import { pipeline, type TextGenerationPipeline } from "@huggingface/transformers";
import type { LLMProvider, ChatMessage, StreamCallbacks } from "../types";

/**
 * Transformers.js provider — runs Hugging Face models via ONNX Runtime
 * in the browser using WebAssembly (no GPU required).
 *
 * Best for small models and text-generation tasks.
 * Models are downloaded from Hugging Face Hub and cached in browser storage.
 *
 * Recommended models:
 *   - "onnx-community/Qwen2.5-0.5B-Instruct" (smallest usable chat model)
 *   - "Xenova/Phi-3-mini-4k-instruct-onnx-web"
 */
export class TransformersJSProvider implements LLMProvider {
  readonly name = "Transformers.js (ONNX/WASM)";
  private generator: TextGenerationPipeline | null = null;

  async init(modelId: string, onProgress?: (p: number) => void): Promise<void> {
    onProgress?.(10);
    this.generator = await pipeline("text-generation", modelId, {
      dtype: "q4",
      device: "wasm",
      progress_callback: (progress: unknown) => {
        const info = progress as Record<string, unknown>;
        if (typeof info.progress === "number") {
          onProgress?.(Math.round(info.progress));
        }
      },
    }) as TextGenerationPipeline;
    onProgress?.(100);
  }

  async chat(messages: ChatMessage[], callbacks?: StreamCallbacks): Promise<string> {
    if (!this.generator) throw new Error("Transformers.js pipeline not initialized");

    try {
      const input = messages.map((m) => ({ role: m.role, content: m.content }));

      const result = await this.generator(input as unknown as Parameters<TextGenerationPipeline>[0], {
        max_new_tokens: 512,
        temperature: 0.7,
        do_sample: true,
      });

      const generated = Array.isArray(result) ? result[0] : result;
      const fullText =
        (generated as unknown as Record<string, unknown>).generated_text ?? "";

      let assistantText: string;
      if (Array.isArray(fullText)) {
        const last = fullText[fullText.length - 1] as ChatMessage | undefined;
        assistantText = last?.content ?? "";
      } else {
        assistantText = String(fullText);
      }

      callbacks?.onToken?.(assistantText);
      callbacks?.onDone?.(assistantText);
      return assistantText;
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      callbacks?.onError?.(error);
      throw error;
    }
  }

  abort(): void {
    // Transformers.js doesn't support mid-generation abort
  }

  async destroy(): Promise<void> {
    this.generator = null;
  }
}
