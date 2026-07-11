export const ErrorType = {
  INVALID_KEY: 'invalid_key',
  NETWORK: 'network',
  TIMEOUT: 'timeout',
  RATE_LIMIT: 'rate_limit',
  UNAVAILABLE: 'unavailable',
  UNKNOWN: 'unknown',
};

export class BaseProvider {
  get id() {
    throw new Error('Provider must implement id getter');
  }

  get label() {
    throw new Error('Provider must implement label getter');
  }

  get keyPlaceholder() {
    return 'API key…';
  }

  get keyHint() {
    return '';
  }

  get requiresKey() {
    return true;
  }

  get models() {
    throw new Error('Provider must implement models getter');
  }

  getBaseUrl() {
    return '';
  }

  validateKeyFormat(key) {
    if (!key || key.trim().length === 0) return 'API key is required';
    return null;
  }

  async testApiKey(apiKey, model) {
    throw new Error('Provider must implement testApiKey');
  }

  async *streamGenerate({ apiKey, model, systemPrompt, userPrompt, signal }) {
    throw new Error('Provider must implement streamGenerate');
  }

  get errorMessages() {
    return {};
  }

  classifyHttpError(status, body) {
    const msgs = this.errorMessages;
    if (status === 401 || status === 403) {
      return {
        type: ErrorType.INVALID_KEY,
        retryable: false,
        userMessage: msgs[ErrorType.INVALID_KEY] || 'Your API key is invalid. Please check it.',
      };
    }
    if (status === 429) {
      return {
        type: ErrorType.RATE_LIMIT,
        retryable: true,
        userMessage: msgs[ErrorType.RATE_LIMIT] || 'Rate limit reached. Wait a moment and try again.',
      };
    }
    if (status >= 500) {
      return {
        type: ErrorType.UNAVAILABLE,
        retryable: true,
        userMessage: msgs[ErrorType.UNAVAILABLE] || 'The service is temporarily unavailable. Please try again later.',
      };
    }
    return {
      type: ErrorType.UNKNOWN,
      retryable: false,
      userMessage: 'Something unexpected happened. Please try again.',
    };
  }

  classifyNetworkError(error) {
    const msgs = this.errorMessages;
    if (error.name === 'AbortError') {
      return {
        type: ErrorType.TIMEOUT,
        retryable: true,
        userMessage: 'The request timed out. The server may be overloaded — please try again.',
      };
    }
    if (
      error.message === 'Failed to fetch' ||
      error.message.includes('NetworkError') ||
      error.message.includes('network')
    ) {
      return {
        type: ErrorType.NETWORK,
        retryable: true,
        userMessage: 'Could not reach the server. Check your internet connection and try again.',
      };
    }
    if (error.name === 'TimeoutError' || error.message.includes('timeout')) {
      return {
        type: ErrorType.TIMEOUT,
        retryable: true,
        userMessage: 'The request timed out. The server may be overloaded — please try again.',
      };
    }
    if (
      error.message.includes('ERR_CONNECTION_REFUSED') ||
      error.message.includes('ECONNREFUSED')
    ) {
      return {
        type: ErrorType.UNAVAILABLE,
        retryable: true,
        userMessage: `${this.label} refused the connection. Make sure the service is running.`,
      };
    }
    return {
      type: ErrorType.UNKNOWN,
      retryable: false,
      userMessage: error.message || 'Something unexpected happened. Please try again.',
    };
  }

  classifyError(errorOrStatus, body) {
    if (typeof errorOrStatus === 'number') {
      return this.classifyHttpError(errorOrStatus, body);
    }
    return this.classifyNetworkError(errorOrStatus);
  }

  throwApiError(statusOrError, body) {
    const { type, userMessage, retryable } = this.classifyError(statusOrError, body);
    const err = new Error(userMessage);
    err.errorType = type;
    err.retryable = retryable;
    throw err;
  }

  static async *parseSSE(body, extractToken) {
    const reader = body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop();
      for (const line of lines) {
        if (!line.startsWith('data: ')) continue;
        const raw = line.slice(6).trim();
        if (raw === '[DONE]') return;
        try {
          const json = JSON.parse(raw);
          const token = extractToken(json);
          if (token) yield token;
        } catch {}
      }
    }
  }

  static async *parseNDJSON(body, extractToken) {
    const reader = body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop();
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed) continue;
        try {
          const json = JSON.parse(trimmed);
          const token = extractToken(json);
          if (token) yield token;
          if (json.done) return;
        } catch {}
      }
    }
  }

  async _fetch(url, options = {}) {
    try {
      const res = await fetch(url, options);
      return res;
    } catch (e) {
      this.throwApiError(e);
    }
  }

  async _handleResponse(res) {
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      this.throwApiError(res.status, data);
    }
    return res;
  }
}
