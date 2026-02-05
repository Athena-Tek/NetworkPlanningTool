export type ChatMessage = { role: 'system'|'user'|'assistant'; content: string };
export type AIProvider = { chat(messages: ChatMessage[], signal?: AbortSignal): Promise<string> };

let provider: AIProvider | null = null;

export async function getAI(): Promise<AIProvider> {
  if (provider) return provider;
  const which = import.meta.env.VITE_AI_PROVIDER;
  if (which === 'anthropic') {
    const { anthropicProvider } = await import('./providers/anthropic');
    provider = anthropicProvider();
  } else {
    const { openAIProvider } = await import('./providers/openai');
    provider = openAIProvider();
  }
  return provider!;
}