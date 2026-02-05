import type { AIProvider, ChatMessage } from '../index';
import { fetchWithRetry } from '../fetchWithRetry';

export const anthropicProvider = (): AIProvider => ({
  async chat(messages: ChatMessage[], signal?: AbortSignal) {
    // Extract system messages into top-level `system` field (Anthropic API requirement)
    const systemMessages = messages.filter(m => m.role === 'system');
    const nonSystemMessages = messages.filter(m => m.role !== 'system');
    const systemText = systemMessages.map(m => m.content).join('\n\n') || undefined;

    const r = await fetchWithRetry(
      `${import.meta.env.VITE_ANTHROPIC_BASE || '/api/anthropic'}/v1/messages`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': import.meta.env.VITE_ANTHROPIC_API_KEY,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model: import.meta.env.VITE_ANTHROPIC_MODEL,
          max_tokens: 8192,
          temperature: 0.2,
          ...(systemText ? { system: systemText } : {}),
          messages: nonSystemMessages.map(m => ({ role: m.role, content: m.content })),
        }),
      },
      { signal },
    );
    const j = await r.json();
    const content = j.content?.[0]?.text ?? '';
    console.log('[AI Response] Length:', content.length, '\n', content.slice(0, 300), content.length > 300 ? '...' : '');
    if (!content) {
      console.warn('[AI Response] Empty response from model. Full API response:', JSON.stringify(j).slice(0, 500));
    }
    return content;
  }
});
