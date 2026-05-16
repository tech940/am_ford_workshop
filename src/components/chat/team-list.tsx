
"use client";

import React from 'react';
import { Circle, MessageSquare, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useQuery, useMutation } from 'convex/react';
import { api } from '../../../convex/_generated/api';

import { Id } from '../../../convex/_generated/dataModel';

interface TeamListProps {
  currentUserId: string;
  searchQuery: string;
  onSelectConversation: (conversationId: string) => void;
  isGroupMode: boolean;
  setIsGroupMode: (val: boolean) => void;
}

import { Users, UserPlus, Check } from 'lucide-react';

export function TeamList({ currentUserId, searchQuery, onSelectConversation, isGroupMode, setIsGroupMode }: TeamListProps) {
  // Get all users from Convex
  const allUsers = useQuery(api.users.getAllUsers) ?? [];
  const getOrCreateConversation = useMutation(api.conversations.getOrCreateConversation);
  const createGroup = useMutation(api.conversations.createGroup);
  
  const [loadingId, setLoadingId] = React.useState<string | null>(null);
  const [selectedMembers, setSelectedMembers] = React.useState<string[]>([]);
  const [groupName, setGroupName] = React.useState('');

  const teamMembers = allUsers.filter(user => 
    user._id !== currentUserId && 
    (user.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
     user.email.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const handleStartChat = async (otherUserId: string) => {
    if (isGroupMode) {
      if (selectedMembers.includes(otherUserId)) {
        setSelectedMembers(selectedMembers.filter(id => id !== otherUserId));
      } else {
        setSelectedMembers([...selectedMembers, otherUserId]);
      }
      return;
    }

    setLoadingId(otherUserId);
    try {
      const conversationId = await getOrCreateConversation({
        userId1: currentUserId as Id<"users">,
        userId2: otherUserId as Id<"users">,
      });
      onSelectConversation(conversationId);
    } catch (error) {
      console.error('Error starting chat:', error);
    } finally {
      setLoadingId(null);
    }
  };

  const handleCreateGroup = async () => {
    if (!groupName.trim() || selectedMembers.length === 0) return;
    
    setLoadingId('group-creating');
    try {
      const conversationId = await createGroup({
        name: groupName.trim(),
        participantIds: [currentUserId as Id<"users">, ...selectedMembers.map(id => id as Id<"users">)],
      });
      onSelectConversation(conversationId);
      setIsGroupMode(false);
      setSelectedMembers([]);
      setGroupName('');
    } catch (error) {
      console.error('Error creating group:', error);
    } finally {
      setLoadingId(null);
    }
  };

  if (allUsers.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-slate-400 p-6">
        <Loader2 className="w-8 h-8 animate-spin mb-2 opacity-20" />
        <p className="text-xs font-bold uppercase tracking-widest text-slate-400">Loading Team...</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-white/20">
      {/* Dynamic Network Header */}
      {!isGroupMode ? (
        <div className="px-6 py-4 border-b border-slate-100/50 flex items-center justify-between bg-white/40 backdrop-blur-md">
          <p className="text-[0.65rem] font-black uppercase tracking-[0.2em] text-slate-400">Team Directory</p>
          <button
            onClick={() => setIsGroupMode(true)}
            className="flex items-center gap-2 px-4 py-2 bg-slate-900 text-white rounded-2xl text-[0.65rem] font-black uppercase tracking-widest hover:bg-emerald-600 hover:scale-105 transition-all shadow-lg shadow-slate-900/20"
          >
            <Users className="w-4 h-4" />
            Establish Group
          </button>
        </div>
      ) : (
        <div className="p-4 border-b border-white/40 bg-emerald-600/90 backdrop-blur-xl space-y-3 animate-in slide-in-from-top-4 duration-500 relative z-20">
          <div className="flex items-center justify-between">
            <h4 className="text-white font-black text-[0.65rem] uppercase tracking-[0.25em]">Initialize Team Node</h4>
            <button 
              onClick={() => {
                setIsGroupMode(false);
                setSelectedMembers([]);
                setGroupName('');
              }}
              className="text-emerald-100 hover:text-white text-[0.6rem] font-black uppercase tracking-widest transition-colors"
            >
              Cancel
            </button>
          </div>
          <div className="space-y-3">
            <input
              type="text"
              placeholder="Assign Group Name..."
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
              className="w-full bg-white/10 border border-white/20 rounded-2xl px-4 py-3 text-white text-xs placeholder:text-emerald-100/40 outline-none focus:bg-white/20 transition-all font-bold tracking-tight"
            />
            <div className="flex items-center justify-between gap-4">
              <span className="text-[0.6rem] text-emerald-50 font-black uppercase tracking-[0.15em]">
                {selectedMembers.length} Members Linked
              </span>
              <button
                disabled={!groupName.trim() || selectedMembers.length === 0 || loadingId === 'group-creating'}
                onClick={handleCreateGroup}
                className="bg-white text-emerald-700 px-5 py-2.5 rounded-2xl text-[0.65rem] font-black uppercase tracking-widest shadow-xl shadow-emerald-900/20 disabled:opacity-40 transition-all hover:scale-105 active:scale-95 flex items-center gap-2"
              >
                {loadingId === 'group-creating' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                Create Group
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="overflow-y-auto no-scrollbar flex-1 p-4 space-y-3">
        {teamMembers.length === 0 ? (
          <div className="p-10 text-center opacity-30">
            <p className="text-slate-400 text-[0.7rem] font-black uppercase tracking-[0.3em]">No Personnel Found</p>
          </div>
        ) : (
          teamMembers.map((member) => {
            const isSelected = selectedMembers.includes(member._id);
            return (
              <button
                key={member._id}
                onClick={() => handleStartChat(member._id)}
                disabled={loadingId === member._id}
                className={cn(
                  "w-full p-4 rounded-[2rem] transition-all duration-500 border flex items-center gap-4 text-left group",
                  isSelected 
                    ? "bg-emerald-50 border-emerald-200 shadow-[0_10px_30px_rgba(16,185,129,0.1)] ring-2 ring-emerald-500/20" 
                    : "bg-white/40 border-white/60 hover:bg-white hover:shadow-[0_8px_30px_rgb(0,0,0,0.04)]"
                )}
              >
                {/* Neural Avatar */}
                <div className="relative flex-shrink-0">
                  <div className={cn(
                    "w-14 h-14 rounded-[1.75rem] flex items-center justify-center font-black text-xl shadow-sm border-2 transition-all duration-500 group-hover:scale-110",
                    isSelected 
                      ? "bg-emerald-600 border-emerald-400 text-white shadow-emerald-200" 
                      : "bg-gradient-to-br from-slate-100 to-slate-200 text-slate-800 border-white/60"
                  )}>
                    {isSelected ? <Check className="w-7 h-7" /> : member.name.charAt(0).toUpperCase()}
                  </div>
                  {member.isOnline && !isGroupMode && (
                    <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-white rounded-2xl flex items-center justify-center shadow-lg">
                      <div className="w-3 h-3 bg-emerald-500 rounded-full animate-pulse" />
                    </div>
                  )}
                </div>

                {/* Core Identity */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <h4 className={cn(
                      "font-black text-[0.9rem] truncate tracking-tight transition-colors",
                      isSelected ? "text-emerald-900" : "text-slate-900"
                    )}>
                      {member.name}
                    </h4>
                    {!isGroupMode && (
                      <div className="w-1 h-1 bg-slate-300 rounded-full" />
                    )}
                  </div>
                  <p className={cn(
                    "text-[0.7rem] font-bold truncate opacity-60",
                    isSelected ? "text-emerald-700" : "text-slate-500"
                  )}>
                    {member.email}
                  </p>
                </div>

                {/* Status Indicator */}
                {!isGroupMode && (
                  <div className="flex-shrink-0 opacity-0 group-hover:opacity-100 transition-all translate-x-2 group-hover:translate-x-0">
                    {loadingId === member._id ? (
                      <Loader2 className="w-5 h-5 text-emerald-500 animate-spin" />
                    ) : (
                      <div className="w-10 h-10 rounded-2xl bg-emerald-50 flex items-center justify-center border border-emerald-100">
                        <MessageSquare className="w-5 h-5 text-emerald-600" />
                      </div>
                    )}
                  </div>
                )}
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
