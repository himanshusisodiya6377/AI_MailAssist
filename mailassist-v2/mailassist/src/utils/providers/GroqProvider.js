import { OpenAICompatibleProvider } from './OpenAICompatibleProvider.js';

export class GroqProvider extends OpenAICompatibleProvider {
  get id() { return 'groq'; }
  get label() { return 'Groq (LLaMA / Mixtral)'; }
  get keyPlaceholder() { return 'gsk_...'; }
  get keyHint() { return 'Get key at console.groq.com — free tier available'; }
  get keyPrefix() { return 'gsk_'; }

  get models() {
    return [
      { id: 'llama-3.3-70b-versatile', label: 'LLaMA 3.3 70B  —  best quality' },
      { id: 'llama-3.1-8b-instant', label: 'LLaMA 3.1 8B  —  ultra fast' },
      { id: 'llama3-70b-8192', label: 'LLaMA 3 70B' },
      { id: 'mixtral-8x7b-32768', label: 'Mixtral 8x7B' },
      { id: 'gemma2-9b-it', label: 'Gemma 2 9B (Google)' },
    ];
  }

  get defaultModel() { return 'llama-3.1-8b-instant'; }

  get errorMessages() {
    return {
      invalid_key: 'Your Groq API key is invalid. Check it at console.groq.com.',
      rate_limit: 'Groq rate limit reached. Wait a moment and try again.',
      unavailable: 'Groq is temporarily unavailable. Please try again later.',
    };
  }

  getBaseUrl() {
    return 'https://api.groq.com/openai';
  }
}
