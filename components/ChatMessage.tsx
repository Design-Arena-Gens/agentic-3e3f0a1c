'use client';

import { Message } from '@/lib/store';
import { User, Bot } from 'lucide-react';

interface ChatMessageProps {
  message: Message;
}

export default function ChatMessage({ message }: ChatMessageProps) {
  const isUser = message.role === 'user';

  return (
    <div className={`flex gap-3 p-4 ${isUser ? 'bg-slate-800' : 'bg-slate-900'}`}>
      <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${
        isUser ? 'bg-blue-600' : 'bg-green-600'
      }`}>
        {isUser ? <User size={18} /> : <Bot size={18} />}
      </div>
      <div className="flex-1 overflow-hidden">
        <div className="text-sm font-semibold mb-1 text-slate-300">
          {isUser ? 'You' : 'AI Assistant'}
        </div>
        <div className="text-slate-100 whitespace-pre-wrap break-words">
          {message.content}
        </div>
        <div className="text-xs text-slate-500 mt-2">
          {new Date(message.timestamp).toLocaleTimeString()}
        </div>
      </div>
    </div>
  );
}
