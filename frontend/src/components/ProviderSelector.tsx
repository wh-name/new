import { PROVIDER_CONFIGS, type ProviderType } from "../llm";

interface Props {
  selected: ProviderType;
  onSelect: (type: ProviderType) => void;
  disabled: boolean;
}

export function ProviderSelector({ selected, onSelect, disabled }: Props) {
  return (
    <div className="provider-selector">
      <h3>Choose LLM Provider</h3>
      <div className="provider-cards">
        {PROVIDER_CONFIGS.map((config) => (
          <button
            key={config.type}
            className={`provider-card ${selected === config.type ? "active" : ""}`}
            onClick={() => onSelect(config.type)}
            disabled={disabled}
          >
            <strong>{config.label}</strong>
            <span className="desc">{config.description}</span>
            <code className="model">{config.defaultModel}</code>
          </button>
        ))}
      </div>
    </div>
  );
}
