import React from 'react';
import { MessageSquare } from 'lucide-react';
import type { ChatMessage } from '../types/chess';

const PRESET_MESSAGES = [
  'Good luck! ♟️',
  'Nice move! ⚡',
  'Well played 👏',
  'Close game! 🔥',
  'Rematch? 🔄',
  'Thanks! 🤝',
];

interface QuickChatProps {
  messages: ChatMessage[];
  disabled: boolean;
  onSend: (text: string) => void;
}

export const QuickChat: React.FC<QuickChatProps> = ({
  messages,
  disabled,
  onSend,
}) => {
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-1.5 text-xs font-medium text-slate-400">
        <MessageSquare className="h-3.5 w-3.5 text-cyan-400" />
        <span>Quick Chat</span>
      </div>

      {messages.length > 0 && (
        <div className="max-h-24 space-y-1 overflow-y-auto rounded-lg border border-slate-800/80 bg-slate-950/60 p-2 text-xs">
          {messages.slice(-12).map((msg) => (
            <div key={msg.id} className="leading-snug">
              <span
                className={`font-semibold ${
                  msg.senderRole === 'host' ? 'text-emerald-300' : 'text-cyan-300'
                }`}
              >
                {msg.senderName}:{' '}
              </span>
              <span className="text-slate-200">{msg.text}</span>
            </div>
          ))}
        </div>
      )}

      <div className="flex flex-wrap gap-1.5">
        {PRESET_MESSAGES.map((preset) => (
          <button
            key={preset}
            type="button"
            disabled={disabled}
            onClick={() => onSend(preset)}
            className="rounded-md border border-slate-700/70 bg-slate-900/80 px-2 py-1 text-[11px] text-slate-200 transition hover:border-emerald-400/50 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-45"
          >
            {preset}
          </button>
        ))}
      </div>
    </div>
  );
};
