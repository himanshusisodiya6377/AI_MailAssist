import { BaseProvider } from './BaseProvider.js';

export class OpenAICompatibleProvider extends BaseProvider {
  get keyPrefix() {
    return '';
  }

  get defaultModel() {
    return this.models[0]?.id || '';
  }

  validateKeyFormat(key) {
    const err = super.validateKeyFormat(key);
    if (err) return err;
    const prefix = this.keyPrefix;
    if (prefix && !key.startsWith(prefix)) {
      return `${this.label} keys start with "${prefix}"`;
    }
    if (key.length < 20) return 'Key looks too short';
    return null;
  }

  async testApiKey(apiKey, model) {
    const base = this.getBaseUrl();
    const res = await this._fetch(`${base}/v1/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: model || this.defaultModel,
        messages: [{ role: 'user', content: 'Hi' }],
        max_tokens: 1,
      }),
    });
    if (res.ok) return { ok: true };
    const data = await res.json().catch(() => ({}));
    this.throwApiError(res.status, data);
  }

  async *streamGenerate({ apiKey, model, systemPrompt, userPrompt, signal }) {
    const base = this.getBaseUrl();
    const res = await this._fetch(`${base}/v1/chat/completions`, {
      method: 'POST',
      signal,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        max_tokens: 600,
        stream: true,
      }),
    });
    await this._handleResponse(res);
    yield* BaseProvider.parseSSE(res.body, (json) => json.choices?.[0]?.delta?.content);
  }
}
