import { OpenAICompatibleProvider } from './OpenAICompatibleProvider.js';

export class OpenRouterProvider extends OpenAICompatibleProvider {
  get id() { return 'openrouter'; }
  get label() { return 'OpenRouter'; }
  get keyPlaceholder() { return 'sk-or-...'; }
  get keyHint() { return 'Get key at openrouter.ai/keys — pay-per-use with many models'; }
  get keyPrefix() { return 'sk-or-'; }

  get models() {
    return [
      { id: 'openai/gpt-4o-mini', label: 'GPT-4o mini via OpenRouter  —  fast & cheap' },
      { id: 'openai/gpt-4o', label: 'GPT-4o via OpenRouter  —  best quality' },
      { id: 'anthropic/claude-sonnet-4-6', label: 'Claude Sonnet via OpenRouter' },
      { id: 'google/gemini-2.0-flash', label: 'Gemini 2.0 Flash via OpenRouter' },
      { id: 'meta-llama/llama-3.3-70b-instruct', label: 'LLaMA 3.3 70B via OpenRouter' },
      { id: 'mistralai/mistral-7b-instruct', label: 'Mistral 7B via OpenRouter' },
      { id: 'deepseek/deepseek-r1', label: 'DeepSeek R1 via OpenRouter' },
    ];
  }

  get defaultModel() { return 'openai/gpt-4o-mini'; }

  get errorMessages() {
    return {
      invalid_key: 'Your OpenRouter API key is invalid. Check it at openrouter.ai/keys.',
      rate_limit: 'OpenRouter rate limit reached. Wait a moment and try again.',
      unavailable: 'OpenRouter is temporarily unavailable. Please try again later.',
    };
  }

  getBaseUrl() {
    return 'https://openrouter.ai/api';
  }
}
