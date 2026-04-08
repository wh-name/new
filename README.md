# 前端集成本地化大模型 — 完整方案

本项目提供了一个 React + TypeScript 的 starter 工程，演示三种主流方式将本地化大语言模型 (LLM) 集成到前端应用中。

## 架构概览

```
┌─────────────────────────────────────────────────────────┐
│                     React 前端应用                        │
│                                                         │
│  ┌─────────────┐   ┌───────────────────────────────┐    │
│  │  Chat UI     │──▶│  useLLM() Hook                │    │
│  │  Components  │   │  (统一接口, 状态管理, 流式响应)   │    │
│  └─────────────┘   └───────────┬───────────────────┘    │
│                                │                        │
│                    ┌───────────┼───────────┐            │
│                    ▼           ▼           ▼            │
│             ┌──────────┐ ┌──────────┐ ┌──────────┐     │
│             │ WebLLM   │ │ Ollama   │ │Trans.js  │     │
│             │ Provider │ │ Provider │ │ Provider │     │
│             └────┬─────┘ └────┬─────┘ └────┬─────┘     │
│                  │            │             │            │
└──────────────────┼────────────┼─────────────┼────────────┘
                   │            │             │
              ┌────▼────┐  ┌───▼────┐   ┌────▼────┐
              │ WebGPU  │  │ Local  │   │  ONNX   │
              │ Runtime │  │ Server │   │ Runtime │
              │(浏览器内)│  │:11434  │   │(WASM)   │
              └─────────┘  └────────┘   └─────────┘
```

## 三种集成方案对比

| 方案 | 运行位置 | 依赖 | GPU 需求 | 适用场景 |
|------|---------|------|---------|---------|
| **WebLLM** | 浏览器内 (WebGPU) | 无后端 | 需要 WebGPU 兼容 GPU | 纯前端、离线应用、隐私敏感 |
| **Ollama** | 本地服务器 | 需安装 Ollama | 推荐 GPU (也支持 CPU) | 开发工具、内部应用、大模型 |
| **Transformers.js** | 浏览器内 (WASM) | 无后端 | 不需要 | 小模型、广泛兼容、文本处理 |

---

## 方案一：WebLLM (推荐 — 纯浏览器方案)

**核心原理**: 通过 WebGPU API 在浏览器中直接运行经 MLC 编译的 LLM 模型。

### 优势
- 完全在浏览器中运行，无需任何后端
- 利用 GPU 加速，推理速度快
- 模型缓存在 IndexedDB 中，首次下载后离线可用
- 数据不出浏览器，隐私性好

### 限制
- 需要支持 WebGPU 的浏览器 (Chrome 113+, Edge 113+)
- 首次加载需下载模型 (小模型 ~200MB)
- 受限于客户端 GPU 显存

### 集成方式

```typescript
import { CreateMLCEngine } from "@mlc-ai/web-llm";

// 1. 初始化引擎 (会下载并缓存模型)
const engine = await CreateMLCEngine("SmolLM2-360M-Instruct-q4f16_1-MLC", {
  initProgressCallback: (report) => console.log(report.progress),
});

// 2. 流式对话
const stream = await engine.chat.completions.create({
  messages: [{ role: "user", content: "你好" }],
  stream: true,
});

for await (const chunk of stream) {
  process.stdout.write(chunk.choices[0]?.delta?.content ?? "");
}
```

### 推荐模型
- `SmolLM2-360M-Instruct-q4f16_1-MLC` — 最小，适合 demo
- `Qwen2.5-0.5B-Instruct-q4f16_1-MLC` — 中文效果好
- `Llama-3.2-1B-Instruct-q4f16_1-MLC` — 效果更好，需要更多显存

---

## 方案二：Ollama (本地服务器方案)

**核心原理**: 前端通过 HTTP 请求与本地运行的 Ollama 服务器通信。

### 优势
- 支持大型模型 (7B, 13B, 70B)
- 利用本机全部 GPU/CPU 资源
- API 兼容 OpenAI 格式
- 模型丰富，社区活跃

### 限制
- 用户需安装 Ollama
- 需处理 CORS (本项目已通过 Vite 代理解决)

### 安装与使用

```bash
# 安装 Ollama
curl -fsSL https://ollama.com/install.sh | sh

# 拉取模型
ollama pull qwen2.5:0.5b    # 小模型，适合测试
ollama pull qwen2.5:7b      # 正式使用推荐
ollama pull llama3.2:3b     # 英文效果好
```

### 集成方式

```typescript
// Ollama 提供标准 REST API，前端直接 fetch
const response = await fetch("http://localhost:11434/api/chat", {
  method: "POST",
  body: JSON.stringify({
    model: "qwen2.5:0.5b",
    messages: [{ role: "user", content: "你好" }],
    stream: true,
  }),
});

// 流式读取
const reader = response.body!.getReader();
const decoder = new TextDecoder();
while (true) {
  const { done, value } = await reader.read();
  if (done) break;
  const json = JSON.parse(decoder.decode(value));
  process.stdout.write(json.message?.content ?? "");
}
```

### CORS 解决方案
开发环境通过 Vite 代理解决:

```typescript
// vite.config.ts
export default defineConfig({
  server: {
    proxy: {
      "/api": {
        target: "http://localhost:11434",
        changeOrigin: true,
      },
    },
  },
});
```

---

## 方案三：Transformers.js (WASM 方案)

**核心原理**: 通过 ONNX Runtime 在 WebAssembly 中运行 Hugging Face 模型。

### 优势
- 不需要 GPU，在任何现代浏览器中运行
- 生态丰富，支持 Hugging Face Hub 上的 ONNX 模型
- 除了文本生成，还支持分类、嵌入、翻译等多种任务

### 限制
- 推理速度较慢 (纯 CPU)
- 适合较小的模型
- 文本生成不支持流式输出 (一次性返回)

### 集成方式

```typescript
import { pipeline } from "@huggingface/transformers";

// 1. 创建 pipeline (首次会下载模型)
const generator = await pipeline("text-generation", "onnx-community/Qwen2.5-0.5B-Instruct", {
  dtype: "q4",
  device: "wasm",
});

// 2. 生成文本
const result = await generator([
  { role: "user", content: "你好" },
], { max_new_tokens: 512 });
```

---

## 项目结构

```
frontend/
├── src/
│   ├── llm/                         # LLM 集成核心层
│   │   ├── types.ts                 # 统一类型定义
│   │   ├── factory.ts               # Provider 工厂 + 配置
│   │   ├── index.ts                 # Barrel exports
│   │   ├── hooks/
│   │   │   └── useLLM.ts           # React Hook (状态 + 流式)
│   │   └── providers/
│   │       ├── index.ts
│   │       ├── webllm.ts           # WebLLM 适配器
│   │       ├── ollama.ts           # Ollama 适配器
│   │       └── transformers.ts     # Transformers.js 适配器
│   ├── components/
│   │   ├── ProviderSelector.tsx     # Provider 选择 UI
│   │   ├── ChatWindow.tsx           # 聊天消息展示
│   │   ├── ChatInput.tsx            # 消息输入框
│   │   └── StatusBar.tsx            # 状态/进度条
│   ├── App.tsx                      # 主应用
│   ├── App.css                      # 样式
│   ├── index.css                    # 全局样式
│   └── main.tsx                     # 入口
├── vite.config.ts                   # Vite 配置 (含 Ollama 代理)
├── package.json
└── tsconfig.json
```

## 核心设计模式

### 1. Provider 抽象接口

所有 LLM 后端实现统一接口，方便切换和扩展:

```typescript
interface LLMProvider {
  readonly name: string;
  init(modelId: string, onProgress?: (p: number) => void): Promise<void>;
  chat(messages: ChatMessage[], callbacks?: StreamCallbacks): Promise<string>;
  abort(): void;
  destroy(): Promise<void>;
}
```

### 2. 工厂模式

通过 `createProvider(type)` 按需创建 provider，支持运行时动态切换。

### 3. React Hook 封装

`useLLM()` hook 封装了所有状态管理 (加载进度、错误处理、消息历史、流式更新)。

```typescript
const { status, messages, init, send, abort, reset, streaming } = useLLM();

// 初始化
await init("webllm");

// 发送消息 (自动处理流式更新)
await send("解释一下量子计算");
```

## 快速开始

```bash
cd frontend
npm install
npm run dev
```

打开 http://localhost:5173, 选择一个 Provider, 点击 "Load Model" 即可开始对话。

## 扩展指南

### 添加新的 Provider

1. 在 `src/llm/providers/` 创建新文件，实现 `LLMProvider` 接口
2. 在 `factory.ts` 中注册新 provider
3. 在 `PROVIDER_CONFIGS` 中添加配置

### 接入其他本地化方案

- **llama.cpp server**: 与 Ollama 类似，实现 REST 调用即可
- **vLLM**: OpenAI 兼容 API，可复用 Ollama provider 的模式
- **LM Studio**: 提供 OpenAI 兼容的本地 API
- **Web Worker**: 将重计算移到 Web Worker 中，避免阻塞 UI 线程
