'use client';

import React, { useState, useEffect, useRef } from 'react';
import { getSocket } from '@/lib/socket';
import { useAuth } from '@/lib/auth-context';
import { Send, Trash2, MessageSquare, AlertCircle } from 'lucide-react';
import toast from 'react-hot-toast';

interface ChatMessageItem {
  id: string;
  content: string;
  createdAt: string;
  user: {
    id: string;
    username: string;
    displayName: string;
    avatar?: string | null;
    role: string;
  };
}

export function ChatPanel({ broadcastId }: { broadcastId: string }) {
  const { user } = useAuth();
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [inputContent, setInputContent] = useState('');
  const [isSending, setIsSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const socket = getSocket();

    const token = typeof window !== 'undefined' ? localStorage.getItem('access_token') : null;
    socket.emit('chat:join', { broadcastId, token });

    socket.on('chat:history', (history: ChatMessageItem[]) => {
      setMessages(history);
      scrollToBottom();
    });

    socket.on('chat:new_message', (msg: ChatMessageItem) => {
      setMessages((prev) => [...prev, msg]);
      scrollToBottom();
    });

    socket.on('chat:message_deleted', ({ messageId }: { messageId: string }) => {
      setMessages((prev) => prev.filter((m) => m.id !== messageId));
    });

    socket.on('chat:error', ({ message }: { message: string }) => {
      toast.error(message);
      setIsSending(false);
    });

    return () => {
      socket.emit('chat:leave', { broadcastId });
      socket.off('chat:history');
      socket.off('chat:new_message');
      socket.off('chat:message_deleted');
      socket.off('chat:error');
    };
  }, [broadcastId]);

  const scrollToBottom = () => {
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 50);
  };

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputContent.trim()) return;

    if (!user) {
      toast.error('Please log in to participate in live chat');
      return;
    }

    const socket = getSocket();
    setIsSending(true);
    socket.emit('chat:message', {
      broadcastId,
      content: inputContent.trim(),
    });

    setInputContent('');
    setIsSending(false);
  };

  const handleDeleteMessage = (messageId: string) => {
    const socket = getSocket();
    socket.emit('chat:delete', { broadcastId, messageId });
  };

  return (
    <div className="flex flex-col h-full bg-surface-card rounded-xl border border-surface-border overflow-hidden">
      {/* Chat Header */}
      <div className="px-4 py-3 border-b border-surface-border flex items-center gap-2 bg-surface-elevated/50">
        <MessageSquare className="w-4 h-4 text-brand-400" />
        <h3 className="font-bold text-sm text-white">Live Room Chat</h3>
        <span className="text-xs text-gray-500 ml-auto">Real-time</span>
      </div>

      {/* Messages Scroll Area */}
      <div className="flex-1 p-4 overflow-y-auto space-y-3 min-h-[300px] max-h-[500px]">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center text-gray-500 py-12">
            <MessageSquare className="w-8 h-8 opacity-40 mb-2" />
            <p className="text-sm">No messages yet.</p>
            <p className="text-xs text-gray-600">Be the first to say hello to the artist!</p>
          </div>
        ) : (
          messages.map((msg) => (
            <div key={msg.id} className="group flex items-start gap-2.5 text-xs">
              <div className="w-6 h-6 rounded-full bg-surface-elevated border border-surface-border flex-shrink-0 flex items-center justify-center font-bold text-[10px] text-brand-300">
                {msg.user?.displayName?.[0] || 'U'}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5 mb-0.5">
                  <span className="font-semibold text-gray-200 truncate">
                    {msg.user?.displayName}
                  </span>
                  {msg.user?.role === 'ARTIST' && (
                    <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-brand-600/30 text-brand-300 border border-brand-500/30">
                      ARTIST
                    </span>
                  )}
                  {msg.user?.role === 'ADMIN' && (
                    <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-purple-600/30 text-purple-300 border border-purple-500/30">
                      MOD
                    </span>
                  )}
                  <span className="text-[10px] text-gray-500 ml-auto">
                    {new Date(msg.createdAt).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
                <p className="text-gray-300 break-words leading-relaxed">{msg.content}</p>
              </div>

              {/* Moderate action */}
              {(user?.role === 'ADMIN' || user?.role === 'ARTIST') && (
                <button
                  onClick={() => handleDeleteMessage(msg.id)}
                  className="opacity-0 group-hover:opacity-100 p-1 text-gray-500 hover:text-red-400 transition-opacity"
                  title="Delete message"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Field */}
      <form onSubmit={handleSendMessage} className="p-3 border-t border-surface-border bg-surface-elevated/30">
        {user ? (
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={inputContent}
              onChange={(e) => setInputContent(e.target.value)}
              placeholder="Send a live chat message..."
              maxLength={300}
              className="flex-1 bg-surface-card border border-surface-border rounded-lg px-3 py-2 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-brand-500 transition-colors"
            />
            <button
              type="submit"
              disabled={isSending || !inputContent.trim()}
              className="p-2 bg-brand-600 hover:bg-brand-500 disabled:opacity-50 text-white rounded-lg transition-colors flex items-center justify-center"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <div className="flex items-center justify-center gap-2 text-xs text-gray-400 py-1">
            <AlertCircle className="w-3.5 h-3.5" />
            <span>
              <a href="/login" className="text-brand-400 hover:underline">
                Log in
              </a>{' '}
              to participate in live chat
            </span>
          </div>
        )}
      </form>
    </div>
  );
}
