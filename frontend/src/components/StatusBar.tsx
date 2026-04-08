import type { LLMProviderStatus } from "../llm";

interface Props {
  status: LLMProviderStatus;
}

export function StatusBar({ status }: Props) {
  const { ready, loading, error, progress, modelId } = status;

  return (
    <div className={`status-bar ${error ? "error" : ready ? "ready" : ""}`}>
      {loading && (
        <>
          <span className="spinner" />
          <span>Loading {modelId}... {progress}%</span>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${progress}%` }} />
          </div>
        </>
      )}
      {ready && <span>Ready — {modelId}</span>}
      {error && <span className="error-text">Error: {error}</span>}
      {!loading && !ready && !error && <span>Select a provider and click "Load Model"</span>}
    </div>
  );
}
