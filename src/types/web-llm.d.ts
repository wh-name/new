declare module '@mlc-ai/web-llm' {
  export function CreateMLCEngine(
    model: string,
    opts?: {
      initProgressCallback?: (report: { progress: number; text: string }) => void;
    },
  ): Promise<{
    reload: (model: string) => Promise<void>;
    chat: {
      completions: {
        create: (params: Record<string, unknown>) => Promise<AsyncIterable<Record<string, unknown>>>;
      };
    };
    unload: () => Promise<void>;
  }>;
}
