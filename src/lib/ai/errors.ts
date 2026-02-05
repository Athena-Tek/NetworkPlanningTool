export type AIErrorKind =
  | 'auth'
  | 'rate_limit'
  | 'timeout'
  | 'server'
  | 'parse'
  | 'validation'
  | 'unknown';

export class AIError extends Error {
  readonly kind: AIErrorKind;
  readonly status: number | undefined;
  readonly retryable: boolean;

  constructor(kind: AIErrorKind, message: string, status?: number) {
    super(message);
    this.name = 'AIError';
    this.kind = kind;
    this.status = status;
    this.retryable = kind === 'rate_limit' || kind === 'server';
  }
}

export function classifyHttpError(status: number, message: string): AIError {
  if (status === 401 || status === 403) {
    return new AIError('auth', message, status);
  }
  if (status === 429) {
    return new AIError('rate_limit', message, status);
  }
  if (status >= 500) {
    return new AIError('server', message, status);
  }
  return new AIError('unknown', message, status);
}
