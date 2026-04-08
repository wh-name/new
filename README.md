# 本地大模型前端集成示例

基于 **Next.js 14 + Ollama** 构建的本地化大语言模型聊天界面，全部计算在本机完成，无需调用任何云端 API，数据不离开本地。

---

## 架构思路

```
浏览器 (React)
    │  HTTP POST /api/chat  (流式 text/plain)
    ▼
Next.js API Route  (/src/app/api/chat/route.ts)
    │  HTTP POST (NDJSON stream)
    ▼
Ollama  (localhost:11434)
    │
    ▼
本地模型文件 (~/.ollama/models/)
```

**关键设计决策：**

| 问题 | 方案 |
|------|------|
| 跨域 / CORS | 用 Next.js API Route 做反向代理，浏览器只访问同域接口 |
| 流式输出 | Ollama 返回 NDJSON → Server 转成纯文本增量流 → 浏览器 `ReadableStream` 实时渲染 |
| 中断生成 | `AbortController` 信号传入 `fetch`，点击停止按钮立即终止 |
| 历史记录 | 存储于 `localStorage`，纯客户端，无需后端数据库 |
| 模型切换 | `/api/models` 查询 Ollama 已安装模型列表，动态渲染选择器 |

---

## 快速开始

### 1. 安装 Ollama

```bash
# macOS / Linux
curl -fsSL https://ollama.com/install.sh | sh

# Windows: 下载安装包 https://ollama.com/download
```

### 2. 拉取一个模型

```bash
ollama pull llama3       # 推荐入门
# 或
ollama pull qwen2        # 中文效果更好
ollama pull mistral
ollama pull phi3
```

### 3. 启动 Ollama 服务

```bash
ollama serve
# 默认监听 http://localhost:11434
```

### 4. 启动前端

```bash
npm install
cp .env.local.example .env.local   # 可选：修改 OLLAMA_BASE_URL
npm run dev
# 打开 http://localhost:3000
```

---

## 目录结构

```
src/
├── app/
│   ├── api/
│   │   ├── chat/route.ts      # 流式聊天代理接口
│   │   └── models/route.ts    # 获取可用模型列表
│   ├── layout.tsx
│   ├── page.tsx
│   └── globals.css
├── components/
│   ├── ChatWindow.tsx          # 主容器：状态管理 + 流式 fetch
│   ├── MessageBubble.tsx       # 消息气泡（含代码块渲染）
│   ├── ChatInput.tsx           # 输入框（Enter 发送 / Stop 按钮）
│   ├── ModelSelector.tsx       # 动态模型下拉选择
│   └── Sidebar.tsx             # 对话历史侧栏
├── lib/
│   ├── ollama.ts               # 服务端 Ollama HTTP 封装
│   └── utils.ts                # 通用工具函数
└── types/
    └── index.ts                # TypeScript 类型定义
```

---

## 扩展方向

- **接入 OpenAI 兼容接口**：将 `src/lib/ollama.ts` 中的 `OLLAMA_BASE` 改为 LM Studio / vLLM / LocalAI 的地址即可，它们均支持 OpenAI Chat Completions 格式
- **System Prompt**：在 `ChatWindow.tsx` 的 `messages` 数组开头插入 `{ role: "system", content: "..." }`
- **RAG（检索增强）**：在 `api/chat/route.ts` 中先检索本地向量库，把相关文档拼入 context
- **多模态**：若使用 `llava` 等视觉模型，可在 ChatInput 增加图片上传，base64 编码后传给 Ollama `/api/chat` 的 `images` 字段
- **持久化**：将 `localStorage` 替换为 SQLite（通过 Prisma/Drizzle）或 IndexedDB 以支持更大历史记录

---

## 环境变量

| 变量 | 默认值 | 说明 |
|------|--------|------|
| `OLLAMA_BASE_URL` | `http://localhost:11434` | Ollama 服务地址 |
| `OLLAMA_DEFAULT_MODEL` | `llama3` | 首次加载时的默认模型 |
