"use client";

import React, { useState } from 'react';
import { X, Search, ArrowLeft, Users, MessageSquare, Sparkles } from 'lucide-react';
import { ConversationList } from './conversation-list';
import { MessageThread } from './message-thread';
import { TeamList } from '@/components/chat/team-list';
import { cn } from '@/lib/utils';

interface ChatPanelProps {
  onClose: () => void;
  currentUserId: string;
}

export function ChatPanel({ onClose, currentUserId }: ChatPanelProps) {
  const [selectedConversationId, setSelectedConversationId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'chats' | 'team'>('chats');
  const [searchQuery, setSearchQuery] = useState('');
  const [isGroupMode, setIsGroupMode] = useState(false);

  const handleBackToList = () => {
    setSelectedConversationId(null);
    setIsGroupMode(false);
  };

  const handleSelectTeamMember = (conversationId: string) => {
    setSelectedConversationId(conversationId);
    setActiveTab('chats');
    setIsGroupMode(false);
  };

  return (
    <div className="fixed bottom-6 right-6 z-[9998] w-[420px] h-[700px] max-h-[calc(100vh-60px)] bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col animate-in slide-in-from-bottom-4 duration-500">
      {/* Modern Header */}
      <div className="bg-gradient-to-r from-[#014568] to-[#003a54] p-5 flex items-center justify-between relative overflow-hidden">
        {/* Animated Background Pattern */}
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-0 left-0 w-32 h-32 bg-white rounded-full blur-3xl animate-pulse"></div>
          <div className="absolute bottom-0 right-0 w-32 h-32 bg-white rounded-full blur-3xl animate-pulse delay-700"></div>
        </div>

        <div className="flex items-center gap-3 relative z-10">
          {selectedConversationId && (
            <button
              onClick={handleBackToList}
              className="p-2 bg-white/10 hover:bg-white/20 rounded-xl transition-all duration-200 backdrop-blur-sm"
            >
              <ArrowLeft className="w-5 h-5 text-white" />
            </button>
          )}
          <div>
            <h3 className="text-white font-bold text-lg flex items-center gap-2">
              <Sparkles className="w-5 h-5" />
              Team Chat
            </h3>
            <p className="text-white/70 text-xs mt-0.5">
              {selectedConversationId ? 'Active conversation' : 'Stay connected'}
            </p>
          </div>
        </div>
        
        <button
          onClick={onClose}
          className="p-2.5 bg-white/10 hover:bg-white/20 rounded-xl transition-all duration-200 backdrop-blur-sm relative z-10"
        >
          <X className="w-5 h-5 text-white" />
        </button>
      </div>

      {/* Tab Navigation */}
      {!selectedConversationId && (
        <div className="px-4 py-3 bg-slate-50 border-b border-slate-200">
          <div className="flex gap-2 bg-white rounded-xl p-1 shadow-sm">
            <button
              onClick={() => {
                setActiveTab('chats');
                setIsGroupMode(false);
              }}
              className={cn(
                "flex-1 py-2.5 rounded-lg text-sm font-semibold transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer",
                activeTab === 'chats'
                  ? "bg-[#014568] text-white shadow-md"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
              )}
            >
              <MessageSquare className="w-4 h-4" />
              Messages
            </button>
            <button
              onClick={() => setActiveTab('team')}
              className={cn(
                "flex-1 py-2.5 rounded-lg text-sm font-semibold transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer",
                activeTab === 'team'
                  ? "bg-[#014568] text-white shadow-md"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
              )}
            >
              <Users className="w-4 h-4" />
              Team
            </button>
          </div>
        </div>
      )}

      {/* Search Bar */}
      {!selectedConversationId && !isGroupMode && (
        <div className="px-4 py-3 bg-white border-b border-slate-200">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={activeTab === 'chats' ? "Search conversations..." : "Search team members..."}
              className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:bg-white focus:border-[#014568] focus:ring-4 focus:ring-[#014568]/10 transition-all placeholder:text-slate-400"
            />
          </div>
        </div>
      )}

      {/* Content Area */}
      <div className="flex-1 overflow-hidden bg-slate-50">
        {selectedConversationId ? (
          <MessageThread
            key={selectedConversationId}
            conversationId={selectedConversationId}
            currentUserId={currentUserId}
          />
        ) : activeTab === 'chats' ? (
          <ConversationList
            currentUserId={currentUserId}
            searchQuery={searchQuery}
            onSelectConversation={setSelectedConversationId}
          />
        ) : (
          <TeamList
            currentUserId={currentUserId}
            searchQuery={searchQuery}
            onSelectConversation={handleSelectTeamMember}
            isGroupMode={isGroupMode}
            setIsGroupMode={setIsGroupMode}
          />
        )}
      </div>
    </div>
  );
}

// Made with Bob
