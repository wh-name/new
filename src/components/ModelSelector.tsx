import { useEffect } from 'react';
import type { ModelInfo, ProviderType } from '../adapters';

interface Props {
  provider: ProviderType;
  model: string;
  models: ModelInfo[];
  onProviderChange: (provider: ProviderType) => void;
  onModelChange: (model: string) => void;
  onRefresh: () => void;
}

const PROVIDERS: { value: ProviderType; label: string }[] = [
  { value: 'ollama', label: 'Ollama (本地服务)' },
  { value: 'webllm', label: 'WebLLM (浏览器端)' },
  { value: 'openai-compat', label: 'OpenAI 兼容 API' },
];

export function ModelSelector({ provider, model, models, onProviderChange, onModelChange, onRefresh }: Props) {
  useEffect(() => {
    onRefresh();
  }, [provider]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="model-selector">
      <div className="selector-group">
        <label>推理后端</label>
        <select value={provider} onChange={e => onProviderChange(e.target.value as ProviderType)}>
          {PROVIDERS.map(p => (
            <option key={p.value} value={p.value}>{p.label}</option>
          ))}
        </select>
      </div>
      <div className="selector-group">
        <label>模型</label>
        <div className="model-select-row">
          <select value={model} onChange={e => onModelChange(e.target.value)}>
            {models.length === 0 && <option value="">-- 无可用模型 --</option>}
            {models.map(m => (
              <option key={m.id} value={m.id}>
                {m.name}{m.size ? ` (${m.size})` : ''}
              </option>
            ))}
          </select>
          <button className="btn-icon" onClick={onRefresh} title="刷新模型列表">↻</button>
        </div>
      </div>
    </div>
  );
}
