import { AIError, classifyHttpError } from './errors';

export interface FetchWithRetryOptions {
  /** Per-attempt timeout in milliseconds (default 180000) */
  timeoutMs?: number;
  /** Maximum number of retries for retryable errors (default 3) */
  maxRetries?: number;
  /** External abort signal for component-level cancellation */
  signal?: AbortSignal;
}

export async function fetchWithRetry(
  url: string,
  init: RequestInit,
  options: FetchWithRetryOptions = {},
): Promise<Response> {
  const { timeoutMs = 180_000, maxRetries = 1, signal: externalSignal } = options;

  let lastError: AIError | undefined;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    // Fail immediately if the external signal is already aborted
    if (externalSignal?.aborted) {
      throw new AIError('timeout', 'Request cancelled');
    }

    const controller = new AbortController();

    // Abort on external signal
    const onExternalAbort = () => controller.abort();
    externalSignal?.addEventListener('abort', onExternalAbort, { once: true });

    // Per-attempt timeout
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(url, {
        ...init,
        signal: controller.signal,
      });

      if (response.ok) {
        return response;
      }

      // Non-OK: read error body and classify
      let body: string;
      try {
        const json = await response.json();
        body = json.error?.message || JSON.stringify(json);
      } catch {
        body = `HTTP ${response.status}`;
      }

      const err = classifyHttpError(response.status, body);

      if (!err.retryable || attempt === maxRetries) {
        throw err;
      }

      lastError = err;
    } catch (err) {
      if (err instanceof AIError) {
        if (!err.retryable || attempt === maxRetries) {
          throw err;
        }
        lastError = err;
      } else if (err instanceof DOMException && (err as DOMException).name === 'AbortError') {
        // Determine if it was the external signal or timeout
        if (externalSignal?.aborted) {
          throw new AIError('timeout', 'Request cancelled');
        }
        const timeoutErr = new AIError('timeout', `Request timed out after ${timeoutMs}ms`);
        if (attempt === maxRetries) {
          throw timeoutErr;
        }
        lastError = timeoutErr;
      } else {
        const msg = (err as Error).message ?? 'Fetch failed';
        // "Failed to fetch" typically means CORS or network connectivity issue
        const detail = msg.includes('Failed to fetch')
          ? 'Network error: unable to reach the AI service. Verify VITE_OPENAI_BASE or VITE_ANTHROPIC_BASE use the proxy paths (/api/openai/v1 or /api/anthropic) and the dev server is running.'
          : msg;
        throw new AIError('unknown', detail);
      }
    } finally {
      clearTimeout(timer);
      externalSignal?.removeEventListener('abort', onExternalAbort);
    }

    // Exponential backoff with jitter before next attempt
    const baseDelay = Math.min(1000 * Math.pow(2, attempt), 4000);
    const jitter = Math.random() * 500;
    await new Promise(r => setTimeout(r, baseDelay + jitter));
  }

  // Should not reach here, but safety net
  throw lastError ?? new AIError('unknown', 'All retries exhausted');
}
