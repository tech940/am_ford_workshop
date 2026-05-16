"use client";

import React from 'react';
import { formatDistanceToNow } from 'date-fns';
import { Circle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useQuery } from 'convex/react';
import { api } from '../../../convex/_generated/api';

interface ConversationListProps {
  currentUserId: string;
  searchQuery: string;
  onSelectConversation: (conversationId: string) => void;
}

import { Id } from '../../../convex/_generated/dataModel';
import { Users, MessageSquare } from 'lucide-react';

export function ConversationList({ currentUserId, searchQuery, onSelectConversation }: ConversationListProps) {
  // Get conversations from Convex
  const conversations = useQuery(api.conversations.getUserConversations, {
    userId: currentUserId as Id<"users">,
  }) ?? [];

  const filteredConversations = conversations.filter(conv => {
    const name = conv.isGroup ? conv.name : conv.otherParticipant?.name;
    return name?.toLowerCase().includes(searchQuery.toLowerCase());
  });

  if (filteredConversations.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-slate-400 p-8">
        <div className="w-16 h-16 rounded-[2rem] bg-slate-50 flex items-center justify-center mb-4 opacity-40">
          <MessageSquare className="w-6 h-6" />
        </div>
        <p className="text-[0.6rem] font-black uppercase tracking-[0.2em] text-slate-400">Neutral Network Silent</p>
      </div>
    );
  }

  return (
    <div className="overflow-y-auto no-scrollbar h-full px-6 py-2 space-y-3 bg-white/20">
      {filteredConversations.map((conversation) => (
        <button
          key={conversation._id}
          onClick={() => onSelectConversation(conversation._id)}
          className="w-full p-4 bg-white/40 hover:bg-white backdrop-blur-xl rounded-[2rem] border border-white/60 shadow-[0_8px_30px_rgb(0,0,0,0.02)] hover:shadow-[0_15px_40px_rgba(0,0,0,0.08)] transition-all duration-500 flex items-center gap-4 text-left group hover:scale-[1.02] active:scale-[0.98]"
        >
          {/* Neural Avatar */}
          <div className="relative flex-shrink-0">
            {conversation.isGroup ? (
              <div className="w-14 h-14 rounded-[1.75rem] bg-indigo-600 text-white flex items-center justify-center font-black shadow-lg shadow-indigo-200 border-2 border-white/20 group-hover:rotate-6 transition-transform">
                <Users className="w-6 h-6" />
              </div>
            ) : (
              <>
                <div className="w-14 h-14 rounded-[1.75rem] bg-gradient-to-br from-slate-100 to-slate-200 text-slate-800 flex items-center justify-center font-black text-xl border-2 border-white/60 shadow-inner group-hover:-rotate-3 transition-transform">
                  {conversation.otherParticipant?.name.charAt(0).toUpperCase()}
                </div>
                {conversation.otherParticipant?.isOnline && (
                  <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-white rounded-2xl flex items-center justify-center shadow-lg">
                    <div className="w-3 h-3 bg-emerald-500 rounded-full animate-pulse" />
                  </div>
                )}
              </>
            )}
          </div>

          {/* Core Info */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between mb-1">
              <h4 className="font-black text-[0.9rem] text-slate-800 truncate tracking-tight">
                {conversation.isGroup ? conversation.name : conversation.otherParticipant?.name}
              </h4>
              {conversation.lastMessageTime && (
                <span className="text-[0.55rem] font-black text-slate-400 uppercase tracking-widest bg-slate-50 px-2 py-1 rounded-lg">
                  {formatDistanceToNow(conversation.lastMessageTime, { addSuffix: false })}
                </span>
              )}
            </div>
            <div className="flex items-center justify-between gap-3">
              <p className={cn(
                "text-[0.7rem] truncate font-bold",
                conversation.unreadCount > 0 ? "text-indigo-600" : "text-slate-400"
              )}>
                {conversation.lastMessage || 'Channel Established'}
              </p>
              {conversation.unreadCount > 0 && (
                <span className="bg-indigo-600 text-white text-[0.6rem] font-black rounded-xl px-2.5 py-1 shadow-lg shadow-indigo-600/30 animate-bounce">
                  {conversation.unreadCount}
                </span>
              )}
            </div>
          </div>
        </button>
      ))}
    </div>
  );
}


// Made with Bob
