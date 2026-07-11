import { GeminiProvider } from './GeminiProvider.js';
import { GroqProvider } from './GroqProvider.js';
import { OpenRouterProvider } from './OpenRouterProvider.js';
import { AnthropicProvider } from './AnthropicProvider.js';
import { OllamaProvider } from './OllamaProvider.js';

const _instances = {};

function get(id) {
  if (!_instances[id]) {
    switch (id) {
      case 'gemini':    _instances[id] = new GeminiProvider(); break;
      case 'groq':      _instances[id] = new GroqProvider(); break;
      case 'openrouter':_instances[id] = new OpenRouterProvider(); break;
      case 'anthropic': _instances[id] = new AnthropicProvider(); break;
      case 'ollama':    _instances[id] = new OllamaProvider(); break;
      default:
        throw new Error(`Unknown provider: ${id}`);
    }
  }
  return _instances[id];
}

function getProviderMeta(id) {
  const p = get(id);
  return {
    label: p.label,
    keyPlaceholder: p.keyPlaceholder,
    keyHint: p.keyHint,
    requiresKey: p.requiresKey,
  };
}

function getProviderModels(id) {
  return get(id).models;
}

export { get, getProviderMeta, getProviderModels };
