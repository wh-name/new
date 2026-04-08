import { useState } from "react";
import { useLLM, PROVIDER_CONFIGS, type ProviderType } from "./llm";
import { ProviderSelector } from "./components/ProviderSelector";
import { ChatWindow } from "./components/ChatWindow";
import { ChatInput } from "./components/ChatInput";
import { StatusBar } from "./components/StatusBar";
import "./App.css";

function App() {
  const [providerType, setProviderType] = useState<ProviderType>("webllm");
  const [customModel, setCustomModel] = useState("");
  const { status, messages, init, send, abort, reset, streaming } = useLLM();

  const defaultModel =
    PROVIDER_CONFIGS.find((c) => c.type === providerType)!.defaultModel;

  const handleInit = () => {
    init(providerType, customModel.trim() || undefined);
  };

  return (
    <div className="app">
      <header>
        <h1>Local LLM Chat</h1>
        <p className="subtitle">
          Run large language models directly in your browser or connect to a local server
        </p>
      </header>

      <ProviderSelector
        selected={providerType}
        onSelect={setProviderType}
        disabled={status.loading}
      />

      <div className="model-input-row">
        <input
          type="text"
          value={customModel}
          onChange={(e) => setCustomModel(e.target.value)}
          placeholder={`Model ID (default: ${defaultModel})`}
          disabled={status.loading}
        />
        <button onClick={handleInit} disabled={status.loading} className="load-btn">
          {status.loading ? "Loading..." : "Load Model"}
        </button>
        {status.ready && (
          <button onClick={reset} className="reset-btn">
            Clear Chat
          </button>
        )}
      </div>

      <StatusBar status={status} />

      <ChatWindow messages={messages} streaming={streaming} />

      <ChatInput
        onSend={send}
        onAbort={abort}
        disabled={!status.ready}
        streaming={streaming}
      />
    </div>
  );
}

export default App;
