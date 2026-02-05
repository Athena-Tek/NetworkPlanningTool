import type { AIProvider, ChatMessage } from '../index';
import { fetchWithRetry } from '../fetchWithRetry';

export const openAIProvider = (): AIProvider => ({
  async chat(messages: ChatMessage[], signal?: AbortSignal) {
    const r = await fetchWithRetry(
      `${import.meta.env.VITE_OPENAI_BASE || '/api/openai/v1'}/chat/completions`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${import.meta.env.VITE_OPENAI_API_KEY}`,
        },
        body: JSON.stringify({
          model: import.meta.env.VITE_OPENAI_MODEL,
          messages,
          temperature: 0.2,
          max_tokens: 8192,
        }),
      },
      { signal },
    );
    const j = await r.json();
    const content = j.choices?.[0]?.message?.content ?? '';
    console.log('[AI Response] Length:', content.length, '\n', content.slice(0, 300), content.length > 300 ? '...' : '');
    if (!content) {
      console.warn('[AI Response] Empty response from model. Full API response:', JSON.stringify(j).slice(0, 500));
    }
    return content;
  }
});
