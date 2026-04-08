import type { LLMProvider } from "./types";
import { WebLLMProvider } from "./providers/webllm";
import { OllamaProvider } from "./providers/ollama";
import { TransformersJSProvider } from "./providers/transformers";

export type ProviderType = "webllm" | "ollama" | "transformers";

export interface ProviderConfig {
  type: ProviderType;
  defaultModel: string;
  label: string;
  description: string;
}

export const PROVIDER_CONFIGS: ProviderConfig[] = [
  {
    type: "webllm",
    defaultModel: "SmolLM2-360M-Instruct-q4f16_1-MLC",
    label: "WebLLM (WebGPU)",
    description: "Runs entirely in-browser via WebGPU. Fastest option with a compatible GPU.",
  },
  {
    type: "ollama",
    defaultModel: "qwen2.5:0.5b",
    label: "Ollama (Local Server)",
    description: "Connects to a local Ollama server. Requires Ollama installed & running.",
  },
  {
    type: "transformers",
    defaultModel: "onnx-community/Qwen2.5-0.5B-Instruct",
    label: "Transformers.js (WASM)",
    description: "Runs via ONNX Runtime in WebAssembly. Works without GPU.",
  },
];

export function createProvider(type: ProviderType): LLMProvider {
  switch (type) {
    case "webllm":
      return new WebLLMProvider();
    case "ollama":
      return new OllamaProvider();
    case "transformers":
      return new TransformersJSProvider();
    default:
      throw new Error(`Unknown provider: ${type}`);
  }
}
