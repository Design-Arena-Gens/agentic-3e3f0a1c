'use client';

import { useEffect, useRef, useState } from 'react';
import { useChatStore } from '@/lib/store';
import { AIClient } from '@/lib/api';
import { voiceService } from '@/lib/voice';
import ChatMessage from '@/components/ChatMessage';
import ChatInput from '@/components/ChatInput';
import Settings from '@/components/Settings';
import { Trash2, Download } from 'lucide-react';

export default function Home() {
  const {
    messages,
    settings,
    isLoading,
    addMessage,
    updateLastMessage,
    clearMessages,
    setLoading,
    voiceEnabled,
    setIsSpeaking,
  } = useChatStore();

  const [client, setClient] = useState<AIClient | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const accumulatedResponse = useRef('');

  useEffect(() => {
    setClient(new AIClient(settings));
  }, [settings]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendMessage = async (content: string) => {
    if (!client || isLoading) return;

    const userMessage = {
      id: Date.now().toString(),
      role: 'user' as const,
      content,
      timestamp: Date.now(),
    };

    addMessage(userMessage);
    setLoading(true);
    accumulatedResponse.current = '';

    const assistantMessage = {
      id: (Date.now() + 1).toString(),
      role: 'assistant' as const,
      content: '',
      timestamp: Date.now(),
    };

    addMessage(assistantMessage);

    const conversationHistory = [
      ...messages
        .filter((m) => m.role !== 'system')
        .map((m) => ({ role: m.role, content: m.content })),
      { role: 'user', content },
    ];

    try {
      await client.sendMessage(conversationHistory, {
        onChunk: (text: string) => {
          accumulatedResponse.current += text;
          updateLastMessage(accumulatedResponse.current);
        },
        onComplete: () => {
          setLoading(false);
          if (voiceEnabled && accumulatedResponse.current) {
            setIsSpeaking(true);
            voiceService.speak(accumulatedResponse.current, () => {
              setIsSpeaking(false);
            });
          }
        },
        onError: (error: Error) => {
          setLoading(false);
          updateLastMessage(`Error: ${error.message}`);
        },
      });
    } catch (error) {
      setLoading(false);
      updateLastMessage(`Error: ${(error as Error).message}`);
    }
  };

  const handleClearChat = () => {
    if (confirm('Are you sure you want to clear all messages?')) {
      clearMessages();
      accumulatedResponse.current = '';
    }
  };

  const handleExportChat = () => {
    const exportData = {
      messages,
      settings,
      exportedAt: new Date().toISOString(),
    };

    const blob = new Blob([JSON.stringify(exportData, null, 2)], {
      type: 'application/json',
    });

    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `chat-export-${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex flex-col h-screen bg-slate-900">
      {/* Header */}
      <header className="bg-slate-800 border-b border-slate-700 p-4">
        <div className="max-w-4xl mx-auto flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-white">Local AI Chat</h1>
            <p className="text-sm text-slate-400">
              {settings.provider === 'ollama' ? 'Ollama' : 'LM Studio'} • {settings.model}
            </p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={handleExportChat}
              className="p-2 bg-slate-700 hover:bg-slate-600 rounded-lg transition-colors"
              title="Export chat"
            >
              <Download size={20} />
            </button>
            <button
              onClick={handleClearChat}
              className="p-2 bg-slate-700 hover:bg-slate-600 rounded-lg transition-colors"
              title="Clear chat"
            >
              <Trash2 size={20} />
            </button>
          </div>
        </div>
      </header>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-4xl mx-auto">
          {messages.length === 0 ? (
            <div className="flex items-center justify-center h-full text-slate-400 p-8">
              <div className="text-center">
                <h2 className="text-2xl font-bold mb-4">Welcome to Local AI Chat</h2>
                <p className="mb-4">
                  Chat with your local AI models via Ollama or LM Studio
                </p>
                <ul className="text-left space-y-2 inline-block">
                  <li>✓ Real-time streaming responses</li>
                  <li>✓ Voice input and output</li>
                  <li>✓ Fully configurable model settings</li>
                  <li>✓ No internet required</li>
                  <li>✓ Complete privacy - all data stays local</li>
                </ul>
                <p className="mt-4 text-sm">
                  Click the settings icon to configure your AI provider
                </p>
              </div>
            </div>
          ) : (
            messages.map((message) => (
              <ChatMessage key={message.id} message={message} />
            ))
          )}
          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Input */}
      <ChatInput onSend={handleSendMessage} disabled={isLoading} />

      {/* Settings */}
      <Settings />
    </div>
  );
}
