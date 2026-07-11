import { BaseProvider } from './BaseProvider.js';

export class OllamaProvider extends BaseProvider {
  constructor() {
    super();
    this._ollamaUrl = 'http://localhost:11434';
  }

  get id() { return 'ollama'; }
  get label() { return 'Ollama (local)'; }
  get keyPlaceholder() { return 'No key needed'; }
  get keyHint() { return 'Run Ollama locally: ollama.com/download'; }
  get requiresKey() { return false; }

  get models() {
    return [
      { id: 'llama3.2', label: 'LLaMA 3.2  —  recommended' },
      { id: 'llama3.1', label: 'LLaMA 3.1' },
      { id: 'mistral', label: 'Mistral 7B' },
      { id: 'gemma2', label: 'Gemma 2' },
      { id: 'phi3', label: 'Phi-3 (Microsoft)' },
      { id: 'qwen2.5', label: 'Qwen 2.5' },
      { id: 'deepseek-r1', label: 'DeepSeek R1' },
      { id: '__custom__', label: 'Custom model name…' },
    ];
  }

  get errorMessages() {
    return {
      unavailable: 'Ollama is not running. Start it with: ollama serve',
    };
  }

  getBaseUrl(ollamaUrl) {
    return (ollamaUrl || 'http://localhost:11434').replace(/\/$/, '');
  }

  validateKeyFormat() {
    return null;
  }

  async testApiKey(apiKey, model, ollamaUrl) {
    const base = this.getBaseUrl(ollamaUrl);
    const res = await this._fetch(`${base}/api/tags`, { method: 'GET' });
    if (res.ok) {
      const data = await res.json().catch(() => ({}));
      const models = data?.models?.map(m => m.name) || [];
      return {
        ok: true,
        info: models.length > 0
          ? `${models.length} model(s) available`
          : 'Server reachable — no models pulled yet',
      };
    }
    const data = await res.json().catch(() => ({}));
    this.throwApiError(res.status, data);
  }

  async *streamGenerate({ apiKey, model, systemPrompt, userPrompt, signal, ollamaUrl }) {
    const base = this.getBaseUrl(ollamaUrl);
    const res = await this._fetch(`${base}/api/chat`, {
      method: 'POST',
      signal,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        stream: true,
        options: { num_predict: 600 },
      }),
    });
    await this._handleResponse(res);
    yield* BaseProvider.parseNDJSON(res.body, (json) => json.message?.content);
  }
}
