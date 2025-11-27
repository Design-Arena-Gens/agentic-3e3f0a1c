import axios from 'axios';
import { ModelSettings } from './store';

export interface StreamCallback {
  onChunk: (text: string) => void;
  onComplete: () => void;
  onError: (error: Error) => void;
}

export class AIClient {
  private settings: ModelSettings;

  constructor(settings: ModelSettings) {
    this.settings = settings;
  }

  updateSettings(settings: ModelSettings) {
    this.settings = settings;
  }

  async testConnection(): Promise<boolean> {
    try {
      if (this.settings.provider === 'ollama') {
        const response = await axios.get(`${this.settings.baseUrl}/api/tags`, {
          timeout: 5000,
        });
        return response.status === 200;
      } else {
        const response = await axios.get(`${this.settings.baseUrl}/v1/models`, {
          timeout: 5000,
        });
        return response.status === 200;
      }
    } catch (error) {
      console.error('Connection test failed:', error);
      return false;
    }
  }

  async fetchModels(): Promise<string[]> {
    try {
      if (this.settings.provider === 'ollama') {
        const response = await axios.get(`${this.settings.baseUrl}/api/tags`);
        return response.data.models?.map((m: any) => m.name) || [];
      } else {
        const response = await axios.get(`${this.settings.baseUrl}/v1/models`);
        return response.data.data?.map((m: any) => m.id) || [];
      }
    } catch (error) {
      console.error('Failed to fetch models:', error);
      return [];
    }
  }

  async sendMessage(
    messages: Array<{ role: string; content: string }>,
    callback: StreamCallback
  ): Promise<void> {
    try {
      if (this.settings.provider === 'ollama') {
        await this.sendOllamaMessage(messages, callback);
      } else {
        await this.sendLMStudioMessage(messages, callback);
      }
    } catch (error) {
      callback.onError(error as Error);
    }
  }

  private async sendOllamaMessage(
    messages: Array<{ role: string; content: string }>,
    callback: StreamCallback
  ): Promise<void> {
    const response = await fetch(`${this.settings.baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: this.settings.model,
        messages: [
          { role: 'system', content: this.settings.systemPrompt },
          ...messages,
        ],
        stream: this.settings.stream,
        options: {
          temperature: this.settings.temperature,
          top_p: this.settings.topP,
          top_k: this.settings.topK,
          num_predict: this.settings.maxTokens,
          repeat_penalty: this.settings.repeatPenalty,
          seed: this.settings.seed,
        },
      }),
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    if (this.settings.stream && response.body) {
      const reader = response.body.getReader();
      const decoder = new TextDecoder();

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value);
        const lines = chunk.split('\n').filter(Boolean);

        for (const line of lines) {
          try {
            const json = JSON.parse(line);
            if (json.message?.content) {
              callback.onChunk(json.message.content);
            }
            if (json.done) {
              callback.onComplete();
              return;
            }
          } catch (e) {
            console.error('Failed to parse chunk:', e);
          }
        }
      }
    } else {
      const data = await response.json();
      callback.onChunk(data.message?.content || '');
      callback.onComplete();
    }
  }

  private async sendLMStudioMessage(
    messages: Array<{ role: string; content: string }>,
    callback: StreamCallback
  ): Promise<void> {
    const response = await fetch(`${this.settings.baseUrl}/v1/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: this.settings.model,
        messages: [
          { role: 'system', content: this.settings.systemPrompt },
          ...messages,
        ],
        temperature: this.settings.temperature,
        top_p: this.settings.topP,
        max_tokens: this.settings.maxTokens,
        stream: this.settings.stream,
        frequency_penalty: this.settings.frequencyPenalty,
        presence_penalty: this.settings.presencePenalty,
      }),
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    if (this.settings.stream && response.body) {
      const reader = response.body.getReader();
      const decoder = new TextDecoder();

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value);
        const lines = chunk.split('\n').filter((line) => line.startsWith('data: '));

        for (const line of lines) {
          const data = line.replace('data: ', '');
          if (data === '[DONE]') {
            callback.onComplete();
            return;
          }

          try {
            const json = JSON.parse(data);
            const content = json.choices?.[0]?.delta?.content;
            if (content) {
              callback.onChunk(content);
            }
          } catch (e) {
            console.error('Failed to parse chunk:', e);
          }
        }
      }
    } else {
      const data = await response.json();
      callback.onChunk(data.choices?.[0]?.message?.content || '');
      callback.onComplete();
    }
  }
}
