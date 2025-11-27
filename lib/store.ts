import { create } from 'zustand';

export interface Message {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: number;
}

export interface ModelSettings {
  provider: 'ollama' | 'lmstudio';
  baseUrl: string;
  model: string;
  temperature: number;
  topP: number;
  topK: number;
  maxTokens: number;
  stream: boolean;
  systemPrompt: string;
  contextLength: number;
  seed?: number;
  repeatPenalty: number;
  frequencyPenalty: number;
  presencePenalty: number;
}

interface ChatStore {
  messages: Message[];
  settings: ModelSettings;
  isLoading: boolean;
  availableModels: string[];
  isConnected: boolean;
  voiceEnabled: boolean;
  isSpeaking: boolean;
  isListening: boolean;

  addMessage: (message: Message) => void;
  updateLastMessage: (content: string) => void;
  clearMessages: () => void;
  updateSettings: (settings: Partial<ModelSettings>) => void;
  setLoading: (loading: boolean) => void;
  setAvailableModels: (models: string[]) => void;
  setConnected: (connected: boolean) => void;
  setVoiceEnabled: (enabled: boolean) => void;
  setIsSpeaking: (speaking: boolean) => void;
  setIsListening: (listening: boolean) => void;
}

export const useChatStore = create<ChatStore>((set) => ({
  messages: [],
  settings: {
    provider: 'ollama',
    baseUrl: 'http://localhost:11434',
    model: 'llama2',
    temperature: 0.7,
    topP: 0.9,
    topK: 40,
    maxTokens: 2048,
    stream: true,
    systemPrompt: 'You are a helpful AI assistant running locally. You can help with tasks, search for information, and answer questions.',
    contextLength: 4096,
    repeatPenalty: 1.1,
    frequencyPenalty: 0.0,
    presencePenalty: 0.0,
  },
  isLoading: false,
  availableModels: [],
  isConnected: false,
  voiceEnabled: false,
  isSpeaking: false,
  isListening: false,

  addMessage: (message) =>
    set((state) => ({ messages: [...state.messages, message] })),

  updateLastMessage: (content) =>
    set((state) => {
      const messages = [...state.messages];
      if (messages.length > 0) {
        messages[messages.length - 1].content = content;
      }
      return { messages };
    }),

  clearMessages: () => set({ messages: [] }),

  updateSettings: (newSettings) =>
    set((state) => ({
      settings: { ...state.settings, ...newSettings },
    })),

  setLoading: (loading) => set({ isLoading: loading }),

  setAvailableModels: (models) => set({ availableModels: models }),

  setConnected: (connected) => set({ isConnected: connected }),

  setVoiceEnabled: (enabled) => set({ voiceEnabled: enabled }),

  setIsSpeaking: (speaking) => set({ isSpeaking: speaking }),

  setIsListening: (listening) => set({ isListening: listening }),
}));
