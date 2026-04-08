import type { LLMConfig } from '../hooks/useLLM';
import type { ProviderType } from '../adapters';

interface Props {
  config: LLMConfig;
  onChange: (patch: Partial<LLMConfig>) => void;
  isOpen: boolean;
  onClose: () => void;
}

export function SettingsPanel({ config, onChange, isOpen, onClose }: Props) {
  if (!isOpen) return null;

  return (
    <div className="settings-overlay" onClick={onClose}>
      <div className="settings-panel" onClick={e => e.stopPropagation()}>
        <div className="settings-header">
          <h3>设置</h3>
          <button className="btn-icon" onClick={onClose}>✕</button>
        </div>

        <div className="settings-body">
          <div className="setting-item">
            <label>Temperature</label>
            <input
              type="range"
              min="0"
              max="2"
              step="0.1"
              value={config.temperature}
              onChange={e => onChange({ temperature: parseFloat(e.target.value) })}
            />
            <span className="setting-value">{config.temperature}</span>
          </div>

          <div className="setting-item">
            <label>最大 Token 数</label>
            <input
              type="number"
              min="128"
              max="32768"
              step="128"
              value={config.maxTokens}
              onChange={e => onChange({ maxTokens: parseInt(e.target.value) || 2048 })}
            />
          </div>

          {config.provider === ('ollama' as ProviderType) && (
            <div className="setting-item">
              <label>Ollama 地址</label>
              <input
                type="text"
                value={config.ollamaUrl}
                onChange={e => onChange({ ollamaUrl: e.target.value })}
                placeholder="http://localhost:11434"
              />
            </div>
          )}

          {config.provider === ('openai-compat' as ProviderType) && (
            <>
              <div className="setting-item">
                <label>API 地址</label>
                <input
                  type="text"
                  value={config.openaiUrl}
                  onChange={e => onChange({ openaiUrl: e.target.value })}
                  placeholder="http://localhost:8000"
                />
              </div>
              <div className="setting-item">
                <label>API Key (可选)</label>
                <input
                  type="password"
                  value={config.openaiKey}
                  onChange={e => onChange({ openaiKey: e.target.value })}
                  placeholder="sk-..."
                />
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
