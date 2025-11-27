'use client';

import { useState, useEffect } from 'react';
import { useChatStore } from '@/lib/store';
import { AIClient } from '@/lib/api';
import { Settings as SettingsIcon, X, RefreshCw } from 'lucide-react';

export default function Settings() {
  const [isOpen, setIsOpen] = useState(false);
  const { settings, updateSettings, setAvailableModels, availableModels, setConnected } = useChatStore();
  const [client, setClient] = useState<AIClient | null>(null);
  const [isTesting, setIsTesting] = useState(false);

  useEffect(() => {
    const newClient = new AIClient(settings);
    setClient(newClient);
    testConnection(newClient);
  }, []);

  const testConnection = async (aiClient: AIClient) => {
    setIsTesting(true);
    const connected = await aiClient.testConnection();
    setConnected(connected);

    if (connected) {
      const models = await aiClient.fetchModels();
      setAvailableModels(models);
      if (models.length > 0 && !models.includes(settings.model)) {
        updateSettings({ model: models[0] });
      }
    }
    setIsTesting(false);
  };

  const handleRefresh = () => {
    if (client) {
      testConnection(client);
    }
  };

  const handleSettingChange = (key: string, value: any) => {
    const newSettings = { ...settings, [key]: value };
    updateSettings({ [key]: value });

    if (key === 'provider' || key === 'baseUrl') {
      const newClient = new AIClient(newSettings as any);
      setClient(newClient);
      testConnection(newClient);
    } else if (client) {
      client.updateSettings(newSettings as any);
    }
  };

  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        className="fixed top-4 right-4 p-3 bg-slate-700 hover:bg-slate-600 rounded-lg transition-colors z-50"
        title="Settings"
      >
        <SettingsIcon size={20} />
      </button>
    );
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-slate-800 rounded-lg w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-slate-800 border-b border-slate-700 p-4 flex justify-between items-center">
          <h2 className="text-xl font-bold flex items-center gap-2">
            <SettingsIcon size={24} />
            Model Settings
          </h2>
          <button
            onClick={() => setIsOpen(false)}
            className="p-2 hover:bg-slate-700 rounded-lg transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Connection Status */}
          <div className="bg-slate-900 p-4 rounded-lg">
            <div className="flex items-center justify-between mb-2">
              <span className="font-semibold">Connection Status</span>
              <button
                onClick={handleRefresh}
                disabled={isTesting}
                className="p-2 hover:bg-slate-700 rounded-lg transition-colors disabled:opacity-50"
              >
                <RefreshCw size={16} className={isTesting ? 'animate-spin' : ''} />
              </button>
            </div>
            <div className="flex items-center gap-2">
              <div className={`w-3 h-3 rounded-full ${useChatStore.getState().isConnected ? 'bg-green-500' : 'bg-red-500'}`} />
              <span className="text-sm">
                {useChatStore.getState().isConnected ? 'Connected' : 'Disconnected'}
              </span>
            </div>
          </div>

          {/* Provider */}
          <div>
            <label className="block text-sm font-medium mb-2">AI Provider</label>
            <select
              value={settings.provider}
              onChange={(e) => handleSettingChange('provider', e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2 focus:outline-none focus:border-blue-500"
            >
              <option value="ollama">Ollama</option>
              <option value="lmstudio">LM Studio</option>
            </select>
          </div>

          {/* Base URL */}
          <div>
            <label className="block text-sm font-medium mb-2">Base URL</label>
            <input
              type="text"
              value={settings.baseUrl}
              onChange={(e) => handleSettingChange('baseUrl', e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2 focus:outline-none focus:border-blue-500"
              placeholder={settings.provider === 'ollama' ? 'http://localhost:11434' : 'http://localhost:1234'}
            />
            <p className="text-xs text-slate-400 mt-1">
              {settings.provider === 'ollama'
                ? 'Default: http://localhost:11434'
                : 'Default: http://localhost:1234'}
            </p>
          </div>

          {/* Model Selection */}
          <div>
            <label className="block text-sm font-medium mb-2">Model</label>
            {availableModels.length > 0 ? (
              <select
                value={settings.model}
                onChange={(e) => handleSettingChange('model', e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2 focus:outline-none focus:border-blue-500"
              >
                {availableModels.map((model) => (
                  <option key={model} value={model}>
                    {model}
                  </option>
                ))}
              </select>
            ) : (
              <input
                type="text"
                value={settings.model}
                onChange={(e) => handleSettingChange('model', e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2 focus:outline-none focus:border-blue-500"
                placeholder="Enter model name"
              />
            )}
          </div>

          {/* System Prompt */}
          <div>
            <label className="block text-sm font-medium mb-2">System Prompt</label>
            <textarea
              value={settings.systemPrompt}
              onChange={(e) => handleSettingChange('systemPrompt', e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2 focus:outline-none focus:border-blue-500 min-h-[100px]"
              placeholder="Define how the AI should behave..."
            />
          </div>

          {/* Temperature */}
          <div>
            <label className="block text-sm font-medium mb-2">
              Temperature: {settings.temperature}
            </label>
            <input
              type="range"
              min="0"
              max="2"
              step="0.1"
              value={settings.temperature}
              onChange={(e) => handleSettingChange('temperature', parseFloat(e.target.value))}
              className="w-full"
            />
            <p className="text-xs text-slate-400 mt-1">
              Higher values make output more random, lower values more focused
            </p>
          </div>

          {/* Top P */}
          <div>
            <label className="block text-sm font-medium mb-2">
              Top P: {settings.topP}
            </label>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={settings.topP}
              onChange={(e) => handleSettingChange('topP', parseFloat(e.target.value))}
              className="w-full"
            />
            <p className="text-xs text-slate-400 mt-1">
              Nucleus sampling threshold
            </p>
          </div>

          {/* Top K */}
          {settings.provider === 'ollama' && (
            <div>
              <label className="block text-sm font-medium mb-2">
                Top K: {settings.topK}
              </label>
              <input
                type="range"
                min="1"
                max="100"
                step="1"
                value={settings.topK}
                onChange={(e) => handleSettingChange('topK', parseInt(e.target.value))}
                className="w-full"
              />
              <p className="text-xs text-slate-400 mt-1">
                Number of top tokens to consider
              </p>
            </div>
          )}

          {/* Max Tokens */}
          <div>
            <label className="block text-sm font-medium mb-2">
              Max Tokens: {settings.maxTokens}
            </label>
            <input
              type="range"
              min="128"
              max="8192"
              step="128"
              value={settings.maxTokens}
              onChange={(e) => handleSettingChange('maxTokens', parseInt(e.target.value))}
              className="w-full"
            />
          </div>

          {/* Repeat Penalty */}
          {settings.provider === 'ollama' && (
            <div>
              <label className="block text-sm font-medium mb-2">
                Repeat Penalty: {settings.repeatPenalty}
              </label>
              <input
                type="range"
                min="0.5"
                max="2"
                step="0.1"
                value={settings.repeatPenalty}
                onChange={(e) => handleSettingChange('repeatPenalty', parseFloat(e.target.value))}
                className="w-full"
              />
            </div>
          )}

          {/* LM Studio Specific */}
          {settings.provider === 'lmstudio' && (
            <>
              <div>
                <label className="block text-sm font-medium mb-2">
                  Frequency Penalty: {settings.frequencyPenalty}
                </label>
                <input
                  type="range"
                  min="-2"
                  max="2"
                  step="0.1"
                  value={settings.frequencyPenalty}
                  onChange={(e) => handleSettingChange('frequencyPenalty', parseFloat(e.target.value))}
                  className="w-full"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">
                  Presence Penalty: {settings.presencePenalty}
                </label>
                <input
                  type="range"
                  min="-2"
                  max="2"
                  step="0.1"
                  value={settings.presencePenalty}
                  onChange={(e) => handleSettingChange('presencePenalty', parseFloat(e.target.value))}
                  className="w-full"
                />
              </div>
            </>
          )}

          {/* Streaming */}
          <div className="flex items-center gap-3">
            <input
              type="checkbox"
              id="stream"
              checked={settings.stream}
              onChange={(e) => handleSettingChange('stream', e.target.checked)}
              className="w-4 h-4"
            />
            <label htmlFor="stream" className="text-sm font-medium">
              Enable Streaming
            </label>
          </div>

          {/* Seed */}
          <div>
            <label className="block text-sm font-medium mb-2">Seed (Optional)</label>
            <input
              type="number"
              value={settings.seed || ''}
              onChange={(e) => handleSettingChange('seed', e.target.value ? parseInt(e.target.value) : undefined)}
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2 focus:outline-none focus:border-blue-500"
              placeholder="Random seed for reproducibility"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
