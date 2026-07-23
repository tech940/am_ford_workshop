"use client";

import React, { useState, useRef, useEffect } from 'react';
import { MessageCircle, X, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { ChatPanel } from './chat-panel';
import { useQuery, useMutation } from 'convex/react';
import { api } from '../../../convex/_generated/api';
import { useCurrentUser } from '@/hooks/use-current-user';
import { getTeamMembers } from '@/app/actions/auth-actions';

export function FloatingChatButton() {
  const [isOpen, setIsOpen] = useState(false);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const buttonRef = useRef<HTMLButtonElement>(null);

  // Get current authenticated user
  const { user, loading } = useCurrentUser();
  
  // Reconcile the whole team directory in Convex (upsert current members,
  // remove anyone no longer on the team — e.g. left over from a previous DB).
  const syncTeam = useMutation(api.users.syncTeam);

  // Sync self and team
  useEffect(() => {
    if (!user || loading) return;

    if ((window as any)._hasSyncedChat) return;
    (window as any)._hasSyncedChat = true;

    const performSync = async () => {
      try {
        const members = await getTeamMembers();
        const roster = [
          { clerkId: user.id, name: user.name || user.email, email: user.email, avatar: undefined },
          ...members.map((m) => ({
            clerkId: m.id,
            name: m.name || m.email,
            email: m.email,
            avatar: undefined,
          })),
        ];
        await syncTeam({ members: roster });
      } catch (err) {
        console.error('[CHAT_SYNC] Error:', err);
      }
    };

    performSync();
  }, [user?.id, loading, syncTeam]);

  // Get Convex user ID
  const convexUser = useQuery(
    api.users.getUserByClerkId,
    user && !loading ? { clerkId: user.id } : "skip"
  );

  // Get unread count
  const unreadCount = useQuery(
    api.messages.getUnreadCount,
    convexUser?._id ? { userId: convexUser._id } : "skip"
  ) ?? 0;

  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0) return;
    setIsDragging(true);
    setDragStart({
      x: e.clientX - position.x,
      y: e.clientY - position.y,
    });
  };

  const handleMouseMove = React.useCallback((e: MouseEvent) => {
    if (!isDragging) return;
    
    const newX = e.clientX - dragStart.x;
    const newY = e.clientY - dragStart.y;
    
    const maxX = window.innerWidth - 70;
    const maxY = window.innerHeight - 70;
    
    setPosition({
      x: Math.max(10, Math.min(newX, maxX)),
      y: Math.max(10, Math.min(newY, maxY)),
    });
  }, [isDragging, dragStart]);

  const handleMouseUp = React.useCallback(() => {
    setIsDragging(false);
  }, []);

  const handleClick = () => {
    if (!isDragging && convexUser) {
      setIsOpen(!isOpen);
    }
  };

  // Initialize position
  useEffect(() => {
    if (!user || loading) return;
    
    const updatePosition = () => {
      setPosition({
        x: window.innerWidth - 90,
        y: window.innerHeight - 90,
      });
    };
    
    updatePosition();
    window.addEventListener('resize', updatePosition);
    return () => window.removeEventListener('resize', updatePosition);
  }, [user, loading]);

  useEffect(() => {
    if (isDragging) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
      return () => {
        window.removeEventListener('mousemove', handleMouseMove);
        window.removeEventListener('mouseup', handleMouseUp);
      };
    }
  }, [isDragging, handleMouseMove, handleMouseUp]);

  if (loading || !user) {
    return null;
  }

  return (
    <>
      <button
        ref={buttonRef}
        onMouseDown={handleMouseDown}
        onClick={handleClick}
        disabled={!convexUser}
        className={cn(
          "fixed z-[9999] w-16 h-16 rounded-2xl shadow-2xl transition-all duration-300 flex items-center justify-center group overflow-hidden",
          isDragging ? "cursor-grabbing scale-110" : "cursor-grab hover:scale-105",
          isOpen
            ? "bg-gradient-to-br from-slate-700 to-slate-800"
            : "bg-gradient-to-br from-[#014568] to-[#003a54] hover:from-[#003a54] hover:to-[#002a3d]",
          !convexUser && "opacity-50 cursor-not-allowed"
        )}
        style={{
          left: `${position.x}px`,
          top: `${position.y}px`,
          touchAction: 'none',
        }}
        title={convexUser ? "Team Chat" : "Syncing..."}
      >
        {/* Animated Background */}
        <div className="absolute inset-0 bg-gradient-to-br from-white/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
        
        {/* Icon */}
        <div className="relative z-10">
          {!convexUser ? (
            <Loader2 className="w-7 h-7 text-white animate-spin" />
          ) : isOpen ? (
            <X className="w-7 h-7 text-white transition-transform group-hover:rotate-90 duration-300" />
          ) : (
            <>
              <MessageCircle className="w-7 h-7 text-white" />
              {(unreadCount ?? 0) > 0 && (
                <span className="absolute -top-2 -right-2 bg-gradient-to-br from-rose-500 to-rose-600 text-white text-xs font-bold rounded-full w-6 h-6 flex items-center justify-center shadow-lg shadow-rose-500/50 animate-bounce">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </>
          )}
        </div>

        {/* Pulse Effect */}
        {!isOpen && convexUser && (
          <span className="absolute inset-0 rounded-2xl bg-[#014568] animate-ping opacity-20"></span>
        )}
      </button>

      {isOpen && convexUser && (
        <ChatPanel 
          onClose={() => setIsOpen(false)}
          currentUserId={convexUser._id}
        />
      )}
    </>
  );
}

// Made with Bob
