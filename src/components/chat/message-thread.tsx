"use client";

import React, { useState, useRef, useEffect } from 'react';
import { Send, Palette, MessageSquare } from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { useQuery, useMutation } from 'convex/react';
import { api } from '../../../convex/_generated/api';
import { Id } from '../../../convex/_generated/dataModel';
interface MessageThreadProps {
  conversationId: string;
  currentUserId: string;
}

const CHAT_THEMES = {
  default: {
    name: 'Modern Slate',
    bg: 'bg-slate-50',
    pattern: 'radial-gradient(#e2e8f0 1px, transparent 1px)',
    size: '20px 20px'
  },
  whatsapp: {
    name: 'Classic Green',
    bg: 'bg-[#e5ddd5]',
    pattern: 'url("https://user-images.githubusercontent.com/15075759/28719144-86dc0f70-73b1-11e7-911d-60d70fcded21.png")',
    size: 'auto'
  },
  midnight: {
    name: 'Deep Midnight',
    bg: 'bg-slate-900',
    pattern: 'radial-gradient(#1e293b 1px, transparent 1px)',
    size: '30px 30px'
  }
};

export function MessageThread({ conversationId, currentUserId }: MessageThreadProps) {
  const [newMessage, setNewMessage] = useState('');
  const [activeTheme, setActiveTheme] = useState<keyof typeof CHAT_THEMES>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('chat-theme') as keyof typeof CHAT_THEMES;
      if (saved && CHAT_THEMES[saved]) return saved;
    }
    return 'default';
  });
  const [showThemeMenu, setShowThemeMenu] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Get conversation info
  const conversation = useQuery(api.conversations.getConversation, {
    conversationId: conversationId as Id<"conversations">,
  });

  // Get messages from Convex
  const messages = useQuery(api.messages.getMessages, {
    conversationId: conversationId as Id<"conversations">,
  }) ?? [];

  // Get typing users
  const typingUsers = useQuery(api.typing.getTypingUsers, {
    conversationId: conversationId as Id<"conversations">,
    currentUserId: currentUserId as Id<"users">,
  }) ?? [];

  // Mutations
  const sendMessage = useMutation(api.messages.sendMessage);
  const markAsRead = useMutation(api.messages.markAsRead);
  const setTypingStatus = useMutation(api.typing.setTypingStatus);

  // Handle Typing Status
  const handleTyping = () => {
    setTypingStatus({
      userId: currentUserId as Id<"users">,
      conversationId: conversationId as Id<"conversations">,
      isTyping: true,
    });

    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);

    typingTimeoutRef.current = setTimeout(() => {
      setTypingStatus({
        userId: currentUserId as Id<"users">,
        conversationId: conversationId as Id<"conversations">,
        isTyping: false,
      });
    }, 3000);
  };

  // Scroll to bottom when messages change or someone starts typing
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, typingUsers]);

  // Mark messages as read when viewing
  useEffect(() => {
    if (messages.length > 0) {
      markAsRead({
        conversationId: conversationId as Id<"conversations">,
        userId: currentUserId as Id<"users">,
      });
    }
  }, [conversationId, currentUserId, messages.length, markAsRead]);

  const handleSend = async () => {
    if (!newMessage.trim()) return;

    try {
      await sendMessage({
        conversationId: conversationId as Id<"conversations">,
        senderId: currentUserId as Id<"users">,
        content: newMessage.trim(),
      });
      setNewMessage('');
      // Immediately stop typing
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      setTypingStatus({
        userId: currentUserId as Id<"users">,
        conversationId: conversationId as Id<"conversations">,
        isTyping: false,
      });
    } catch (error) {
      console.error('Failed to send message:', error);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const changeTheme = (theme: keyof typeof CHAT_THEMES) => {
    setActiveTheme(theme);
    localStorage.setItem('chat-theme', theme);
    setShowThemeMenu(false);
  };

  const theme = CHAT_THEMES[activeTheme];

  return (
    <div className="flex flex-col h-full relative bg-slate-50/20">
      {/* Holographic Theme Selector */}
      <div className="absolute top-6 right-6 z-20">
        <button
          onClick={() => setShowThemeMenu(!showThemeMenu)}
          className="w-10 h-10 bg-white/40 backdrop-blur-xl rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-white/60 text-slate-500 hover:text-emerald-600 hover:scale-110 transition-all duration-300 flex items-center justify-center"
        >
          <Palette className="w-5 h-5" />
        </button>

        {showThemeMenu && (
          <div className="absolute top-14 right-0 w-52 bg-white/90 backdrop-blur-2xl rounded-[2rem] shadow-[0_20px_50px_rgba(0,0,0,0.1)] border border-white/60 p-3 animate-in zoom-in-90 slide-in-from-top-4 duration-300 z-50">
            <p className="text-[0.6rem] font-black uppercase tracking-[0.2em] text-slate-400 px-4 py-2">Select Universe</p>
            {Object.entries(CHAT_THEMES).map(([key, t]) => (
              <button
                key={key}
                onClick={() => changeTheme(key as keyof typeof CHAT_THEMES)}
                className={cn(
                  "w-full text-left px-5 py-3.5 rounded-[1.25rem] text-[0.65rem] font-black uppercase tracking-widest transition-all mb-1 last:mb-0",
                  activeTheme === key
                    ? "bg-slate-900 text-white shadow-lg shadow-slate-900/20"
                    : "text-slate-500 hover:bg-slate-100/80"
                )}
              >
                {t.name}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Nebula Messages Container */}
      <div
        className={cn("flex-1 overflow-y-auto no-scrollbar p-8 space-y-8 transition-all duration-700", theme.bg)}
        style={{
          backgroundImage: theme.pattern,
          backgroundSize: theme.size,
          backgroundBlendMode: activeTheme === 'midnight' ? 'soft-light' : 'overlay'
        }}
      >
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-slate-400 space-y-4 opacity-40">
            <div className="w-20 h-20 rounded-[2.5rem] bg-slate-100 flex items-center justify-center border border-slate-200/50">
              <MessageSquare className="w-8 h-8" />
            </div>
            <p className="text-[0.7rem] font-black uppercase tracking-[0.3em]">Neural Link Empty</p>
          </div>
        ) : (
          messages.map((message) => {
            const isOwnMessage = message.senderId === currentUserId;

            return (
              <div
                key={message._id}
                className={cn(
                  "flex animate-in fade-in slide-in-from-bottom-4 duration-500",
                  isOwnMessage ? "justify-end" : "justify-start"
                )}
              >
                <div
                  className={cn(
                    "max-w-[85%] px-5 py-3.5 shadow-[0_12px_40px_rgba(0,0,0,0.06)] border transition-all hover:scale-[1.02] duration-300",
                    isOwnMessage
                      ? "bg-gradient-to-br from-emerald-600 to-teal-700 border-emerald-500/30 text-white rounded-[1.75rem] rounded-br-none shadow-emerald-900/10"
                      : activeTheme === 'midnight'
                        ? "bg-slate-800/80 backdrop-blur-xl border-white/5 text-slate-100 rounded-[1.75rem] rounded-bl-none"
                        : "bg-white/90 backdrop-blur-xl border-slate-200/60 text-slate-900 rounded-[1.75rem] rounded-bl-none shadow-[0_10px_30px_rgba(0,0,0,0.04)]"
                  )}
                >
                  {/* Sender Identity for Groups */}
                  {conversation?.isGroup && !isOwnMessage && (
                    <p className={cn(
                      "text-[0.55rem] font-black uppercase tracking-[0.2em] mb-2",
                      activeTheme === 'midnight' ? "text-emerald-400 opacity-80" : "text-emerald-700"
                    )}>
                      {message.sender?.name}
                    </p>
                  )}

                  <p className="text-[0.85rem] leading-[1.6] whitespace-pre-wrap break-words font-semibold tracking-tight">
                    {message.content}
                  </p>

                  <div className={cn(
                    "flex items-center gap-2 mt-2",
                    isOwnMessage ? "justify-end" : "justify-start"
                  )}>
                    <span className={cn(
                      "text-[0.6rem] font-bold",
                      isOwnMessage ? "text-emerald-50 opacity-60" : "text-slate-500"
                    )}>
                      {format(message.timestamp, 'HH:mm')}
                    </span>
                    {isOwnMessage && message.isRead && (
                      <div className="flex gap-0.5">
                        <div className="w-1 h-1 bg-emerald-300 rounded-full animate-pulse" />
                        <div className="w-1 h-1 bg-emerald-300 rounded-full animate-pulse delay-75" />
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}

        {/* Dynamic Activity Indicator */}
        {typingUsers.length > 0 && (
          <div className="flex justify-start animate-in fade-in zoom-in-95 duration-500">
            <div className={cn(
              "rounded-2xl px-5 py-3 shadow-xl flex items-center gap-3 border transition-all",
              activeTheme === 'midnight' ? "bg-slate-800/50 border-white/5" : "bg-white/90 backdrop-blur-xl border-slate-200/60"
            )}>
              <div className="flex gap-1.5">
                <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-bounce [animation-duration:0.8s]" style={{ animationDelay: '0ms' }} />
                <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-bounce [animation-duration:0.8s]" style={{ animationDelay: '150ms' }} />
                <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-bounce [animation-duration:0.8s]" style={{ animationDelay: '300ms' }} />
              </div>
              <p className={cn(
                "text-[0.6rem] font-black uppercase tracking-[0.2em] italic",
                activeTheme === 'midnight' ? "text-emerald-400" : "text-emerald-600"
              )}>
                {typingUsers[0]} Transmitting...
              </p>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Floating Input Pod */}
      <div className={cn(
        "p-6 transition-all duration-500",
        activeTheme === 'midnight' ? "bg-slate-900/40" : "bg-transparent"
      )}>
        <div className={cn(
          "flex items-end gap-4 p-2 rounded-[2rem] shadow-[0_15px_40px_-10px_rgba(0,0,0,0.15)] border-2 transition-all group focus-within:scale-[1.01] focus-within:shadow-2xl",
          activeTheme === 'midnight'
            ? "bg-slate-800/80 border-white/5"
            : "bg-white border-slate-200"
        )}>
          <textarea
            value={newMessage}
            onChange={(e) => {
              setNewMessage(e.target.value);
              handleTyping();
            }}
            onKeyPress={handleKeyPress}
            placeholder="Secure transmission..."
            rows={1}
            className={cn(
              "flex-1 resize-none bg-transparent rounded-2xl px-4 py-3.5 text-sm outline-none max-h-32 font-bold tracking-tight",
              activeTheme === 'midnight' ? "text-white placeholder:text-slate-500" : "text-slate-900 placeholder:text-slate-400"
            )}
            style={{ minHeight: '48px' }}
          />
          <button
            onClick={handleSend}
            disabled={!newMessage.trim()}
            className="w-12 h-12 bg-slate-900 text-white rounded-2xl hover:bg-emerald-600 hover:scale-105 active:scale-95 transition-all flex items-center justify-center shadow-xl shadow-slate-900/20 disabled:opacity-30 disabled:hover:scale-100"
          >
            <Send className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
