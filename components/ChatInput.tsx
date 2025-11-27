'use client';

import { useState, useRef, useEffect } from 'react';
import { Send, Mic, MicOff, Volume2, VolumeX } from 'lucide-react';
import { useChatStore } from '@/lib/store';
import { voiceService } from '@/lib/voice';

interface ChatInputProps {
  onSend: (message: string) => void;
  disabled: boolean;
}

export default function ChatInput({ onSend, disabled }: ChatInputProps) {
  const [input, setInput] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const {
    voiceEnabled,
    setVoiceEnabled,
    isListening,
    setIsListening,
    isSpeaking,
    setIsSpeaking,
  } = useChatStore();

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = textareaRef.current.scrollHeight + 'px';
    }
  }, [input]);

  const handleSend = () => {
    if (input.trim() && !disabled) {
      onSend(input.trim());
      setInput('');
      setInterimTranscript('');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const toggleVoice = () => {
    if (!voiceService.isAvailable()) {
      alert('Voice features are not available in your browser');
      return;
    }
    setVoiceEnabled(!voiceEnabled);
    if (isSpeaking) {
      voiceService.stopSpeaking();
      setIsSpeaking(false);
    }
  };

  const toggleListening = () => {
    if (!voiceService.isAvailable()) {
      alert('Speech recognition is not available in your browser');
      return;
    }

    if (isListening) {
      voiceService.stopListening();
      setIsListening(false);
      setInterimTranscript('');
    } else {
      setIsListening(true);
      voiceService.startListening(
        (transcript, isFinal) => {
          if (isFinal) {
            setInput((prev) => prev + ' ' + transcript);
            setInterimTranscript('');
          } else {
            setInterimTranscript(transcript);
          }
        },
        () => {
          setIsListening(false);
          setInterimTranscript('');
        },
        (error) => {
          console.error('Speech recognition error:', error);
          setIsListening(false);
          setInterimTranscript('');
        }
      );
    }
  };

  const displayText = input + (interimTranscript ? ' ' + interimTranscript : '');

  return (
    <div className="border-t border-slate-700 bg-slate-800 p-4">
      <div className="max-w-4xl mx-auto flex gap-2">
        <div className="flex-1 relative">
          <textarea
            ref={textareaRef}
            value={displayText}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={isListening ? 'Listening...' : 'Type your message... (Shift+Enter for new line)'}
            disabled={disabled}
            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-3 pr-12 focus:outline-none focus:border-blue-500 resize-none min-h-[52px] max-h-32 disabled:opacity-50"
            rows={1}
          />
          {interimTranscript && (
            <div className="absolute bottom-2 right-14 text-xs text-slate-400 italic">
              ...
            </div>
          )}
        </div>

        <button
          onClick={toggleVoice}
          className={`p-3 rounded-lg transition-colors ${
            voiceEnabled
              ? 'bg-green-600 hover:bg-green-700'
              : 'bg-slate-700 hover:bg-slate-600'
          }`}
          title={voiceEnabled ? 'Voice enabled' : 'Voice disabled'}
        >
          {voiceEnabled ? <Volume2 size={20} /> : <VolumeX size={20} />}
        </button>

        <button
          onClick={toggleListening}
          disabled={disabled}
          className={`p-3 rounded-lg transition-colors disabled:opacity-50 ${
            isListening
              ? 'bg-red-600 hover:bg-red-700 animate-pulse'
              : 'bg-slate-700 hover:bg-slate-600'
          }`}
          title={isListening ? 'Stop listening' : 'Start voice input'}
        >
          {isListening ? <MicOff size={20} /> : <Mic size={20} />}
        </button>

        <button
          onClick={handleSend}
          disabled={disabled || !input.trim()}
          className="p-3 bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          title="Send message"
        >
          <Send size={20} />
        </button>
      </div>
    </div>
  );
}
