import { BaseProvider } from './BaseProvider.js';

export class GeminiProvider extends BaseProvider {
  get id() { return 'gemini'; }
  get label() { return 'Google Gemini'; }
  get keyPlaceholder() { return 'AIza... or AQ....'; }
  get keyHint() { return 'Get key at aistudio.google.com/apikey'; }

  get models() {
    return [
      { id: 'gemini-2.0-flash', label: 'Gemini 2.0 Flash  —  fast & cheap' },
      { id: 'gemini-2.0-flash-lite', label: 'Gemini 2.0 Flash Lite  —  cheapest' },
      { id: 'gemini-1.5-pro', label: 'Gemini 1.5 Pro  —  best quality' },
      { id: 'gemini-1.5-flash', label: 'Gemini 1.5 Flash' },
    ];
  }

  get errorMessages() {
    return {
      invalid_key: 'Your Gemini API key is invalid or lacks access. Check it at aistudio.google.com/apikey.',
      rate_limit: 'Gemini rate limit reached. Check your quota at aistudio.google.com — new AQ. keys often need billing set up.',
      unavailable: 'Google Gemini is temporarily unavailable. Please try again later.',
    };
  }

  getBaseUrl() {
    return 'https://generativelanguage.googleapis.com';
  }

  validateKeyFormat(key) {
    const err = super.validateKeyFormat(key);
    if (err) return err;
    if (!key.startsWith('AIza') && !key.startsWith('AQ.'))
      return 'Gemini keys start with "AIza" or "AQ."';
    if (key.length < 20) return 'Key looks too short';
    return null;
  }

  async testApiKey(apiKey, model) {
    const base = this.getBaseUrl();
    const m = model || 'gemini-2.0-flash';
    const res = await this._fetch(
      `${base}/v1beta/models/${m}:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: 'Hi' }] }],
          generationConfig: { maxOutputTokens: 1 },
        }),
      }
    );
    if (res.ok) return { ok: true };
    const data = await res.json().catch(() => ({}));
    this.throwApiError(res.status, data);
  }

  async *streamGenerate({ apiKey, model, systemPrompt, userPrompt, signal }) {
    const base = this.getBaseUrl();
    const res = await this._fetch(
      `${base}/v1beta/models/${model}:streamGenerateContent?key=${apiKey}&alt=sse`,
      {
        method: 'POST',
        signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
          generationConfig: { maxOutputTokens: 600 },
        }),
      }
    );
    await this._handleResponse(res);
    yield* BaseProvider.parseSSE(res.body, (json) =>
      json.candidates?.[0]?.content?.parts?.[0]?.text
    );
  }
}
