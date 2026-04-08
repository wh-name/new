import { useState, useRef, useEffect } from 'react';
import { MessageBubble } from './MessageBubble';
import { ModelSelector } from './ModelSelector';
import { SettingsPanel } from './SettingsPanel';
import { useLLM } from '../hooks/useLLM';

export function ChatWindow() {
  const {
    config,
    updateConfig,
    messages,
    isStreaming,
    error,
    models,
    loadingProgress,
    sendMessage,
    stopGeneration,
    clearMessages,
    refreshModels,
  } = useLLM();

  const [input, setInput] = useState('');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    sendMessage(input);
    setInput('');
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  return (
    <div className="chat-container">
      <header className="chat-header">
        <div className="header-left">
          <h1>本地 LLM 对话</h1>
        </div>
        <ModelSelector
          provider={config.provider}
          model={config.model}
          models={models}
          onProviderChange={p => updateConfig({ provider: p, model: '' })}
          onModelChange={m => updateConfig({ model: m })}
          onRefresh={refreshModels}
        />
        <div className="header-actions">
          <button className="btn-icon" onClick={clearMessages} title="清空对话">🗑</button>
          <button className="btn-icon" onClick={() => setSettingsOpen(true)} title="设置">⚙</button>
        </div>
      </header>

      {loadingProgress && (
        <div className="loading-bar">
          <div className="loading-bar-fill" style={{ width: `${loadingProgress.progress * 100}%` }} />
          <span className="loading-text">{loadingProgress.text}</span>
        </div>
      )}

      {error && (
        <div className="error-banner">
          {error}
          <button className="btn-icon" onClick={() => {}}>✕</button>
        </div>
      )}

      <div className="messages-area">
        {messages.length === 0 && (
          <div className="empty-state">
            <div className="empty-icon">💬</div>
            <h2>开始对话</h2>
            <p>选择一个本地模型，然后输入你的问题</p>
            <div className="quick-tips">
              <div className="tip">
                <strong>Ollama</strong> — 在本地运行大模型服务，支持 Qwen、Llama 等
              </div>
              <div className="tip">
                <strong>WebLLM</strong> — 直接在浏览器中运行，无需后端，完全离线
              </div>
              <div className="tip">
                <strong>OpenAI 兼容</strong> — 连接 vLLM、LM Studio 等任何 OpenAI 格式 API
              </div>
            </div>
          </div>
        )}
        {messages.map((msg, i) => (
          <MessageBubble
            key={i}
            message={msg}
            isStreaming={isStreaming && i === messages.length - 1}
          />
        ))}
        <div ref={messagesEndRef} />
      </div>

      <form className="input-area" onSubmit={handleSubmit}>
        <textarea
          className="chat-input"
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="输入消息... (Enter 发送，Shift+Enter 换行)"
          rows={1}
          disabled={isStreaming}
        />
        {isStreaming ? (
          <button type="button" className="btn-stop" onClick={stopGeneration}>■ 停止</button>
        ) : (
          <button type="submit" className="btn-send" disabled={!input.trim()}>发送</button>
        )}
      </form>

      <SettingsPanel
        config={config}
        onChange={updateConfig}
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
      />
    </div>
  );
}
