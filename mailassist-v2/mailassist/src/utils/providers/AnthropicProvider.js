import { BaseProvider } from './BaseProvider.js';

export class AnthropicProvider extends BaseProvider {
  get id() { return 'anthropic'; }
  get label() { return 'Anthropic (Claude)'; }
  get keyPlaceholder() { return 'sk-ant-...'; }
  get keyHint() { return 'Get key at console.anthropic.com'; }

  get models() {
    return [
      { id: 'claude-haiku-4-5-20251001', label: 'Claude Haiku  —  fast & cheap' },
      { id: 'claude-sonnet-4-6', label: 'Claude Sonnet  —  best quality' },
    ];
  }

  get errorMessages() {
    return {
      invalid_key: 'Your Anthropic API key is invalid. Check it at console.anthropic.com.',
      rate_limit: 'Anthropic rate limit reached. Wait a moment and try again.',
      unavailable: 'Anthropic is temporarily unavailable. Please try again later.',
    };
  }

  getBaseUrl() {
    return 'https://api.anthropic.com';
  }

  validateKeyFormat(key) {
    const err = super.validateKeyFormat(key);
    if (err) return err;
    if (!key.startsWith('sk-ant-'))
      return 'Anthropic keys start with "sk-ant-"';
    if (key.length < 20) return 'Key looks too short';
    return null;
  }

  async testApiKey(apiKey, model) {
    const base = this.getBaseUrl();
    const res = await this._fetch(`${base}/v1/messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true',
      },
      body: JSON.stringify({
        model: model || 'claude-haiku-4-5-20251001',
        max_tokens: 1,
        messages: [{ role: 'user', content: 'Hi' }],
      }),
    });
    if (res.ok) return { ok: true };
    const data = await res.json().catch(() => ({}));
    this.throwApiError(res.status, data);
  }

  async *streamGenerate({ apiKey, model, systemPrompt, userPrompt, signal }) {
    const base = this.getBaseUrl();
    const res = await this._fetch(`${base}/v1/messages`, {
      method: 'POST',
      signal,
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true',
      },
      body: JSON.stringify({
        model,
        max_tokens: 600,
        system: systemPrompt,
        messages: [{ role: 'user', content: userPrompt }],
        stream: true,
      }),
    });
    await this._handleResponse(res);
    yield* BaseProvider.parseSSE(res.body, (json) => {
      if (json.type === 'content_block_delta') {
        return json.delta?.text;
      }
    });
  }
}
