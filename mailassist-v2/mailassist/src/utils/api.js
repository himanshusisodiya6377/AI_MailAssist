import { ErrorType } from './providers/BaseProvider.js';
import { get, getProviderMeta, getProviderModels } from './providers/registry.js';

// ── Derived from provider instances (never out of sync) ──

const PROVIDER_IDS = ['gemini', 'groq', 'openrouter', 'anthropic', 'ollama'];

export const PROVIDERS = Object.fromEntries(
  PROVIDER_IDS.map(id => {
    const meta = getProviderMeta(id);
    return [id, {
      label: meta.label,
      keyPlaceholder: meta.keyPlaceholder,
      keyHint: meta.keyHint,
      requiresKey: meta.requiresKey,
    }];
  })
);

export const MODELS = Object.fromEntries(
  PROVIDER_IDS.map(id => [id, getProviderModels(id)])
);

// ── Helpers ──

export function maskKey(key) {
  if (!key || key.length < 8) return '••••••••';
  return key.slice(0, 6) + '••••••' + key.slice(-4);
}

export function validateKeyFormat(key, provider) {
  try {
    const inst = get(provider);
    return inst.validateKeyFormat(key);
  } catch {
    return key && key.trim().length > 0 ? null : 'API key is required';
  }
}

// ── Test connection ──

export async function testApiKey(apiKey, provider, model, ollamaUrl) {
  try {
    const inst = get(provider);
    const inputModel = model || inst.models?.[0]?.id;
    const result = await inst.testApiKey(apiKey, inputModel, ollamaUrl);
    return result;
  } catch (e) {
    return {
      ok: false,
      error: e.message || 'Connection failed',
      type: e.errorType || ErrorType.UNKNOWN,
      retryable: e.retryable || false,
    };
  }
}

export async function* streamGenerate({
  apiKey, provider, model, systemPrompt, userPrompt, signal, ollamaUrl,
}) {
  const inst = get(provider);

  if (!apiKey && inst.requiresKey) {
    const err = new Error('No API key configured. Open the MailAssist popup to set one up.');
    err.errorType = ErrorType.INVALID_KEY;
    err.retryable = false;
    throw err;
  }

  if (!model) {
    const err = new Error('No model selected. Open the MailAssist popup to choose one.');
    err.errorType = ErrorType.UNKNOWN;
    err.retryable = false;
    throw err;
  }

  yield* inst.streamGenerate({ apiKey, model, systemPrompt, userPrompt, signal, ollamaUrl });
}
