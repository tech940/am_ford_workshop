
"use client";

import { useEffect, useRef } from 'react';
import { useQuery } from 'convex/react';
import { api } from '../../../convex/_generated/api';
import { useCurrentUser } from '@/hooks/use-current-user';

const NOTIFICATION_SOUND_URL = 'https://assets.mixkit.co/active_storage/sfx/2358/2358-preview.mp3';

interface ExtendedNotificationOptions extends NotificationOptions {
  renotify?: boolean;
  timestamp?: number;
}

export function NotificationManager() {
  const { user } = useCurrentUser();
  const lastMessageTimeRef = useRef<number>(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Initialize start time to ignore existing unread messages
  useEffect(() => {
    lastMessageTimeRef.current = Date.now();
  }, []);

  // Get Convex user
  const convexUser = useQuery(
    api.users.getUserByClerkId,
    user ? { clerkId: user.id } : "skip"
  );

  // Get all messages for the user across all conversations
  // Only query if we have a valid convex user ID
  const unreadMessages = useQuery(
    api.messages.getUnreadMessagesForUser,
    convexUser?._id ? { userId: convexUser._id } : "skip"
  );

  // Safely handle undefined unreadMessages
  const messages = unreadMessages ?? [];

  // Initialize audio
  useEffect(() => {
    audioRef.current = new Audio(NOTIFICATION_SOUND_URL);
  }, []);

  // Request Notification Permission
  useEffect(() => {
    if ("Notification" in window && Notification.permission === "default") {
      Notification.requestPermission();
    }
  }, []);

  // Handle New Messages
  useEffect(() => {
    // Only process if we have a valid user and convex user
    if (!user || !convexUser || messages.length === 0) {
      return;
    }

    let playedSound = false;
    let maxTimestamp = lastMessageTimeRef.current;

    // Process all messages in the unread queue
    messages.forEach(msg => {
      if (msg.timestamp > lastMessageTimeRef.current) {
        // Update the max timestamp we've seen
        if (msg.timestamp > maxTimestamp) maxTimestamp = msg.timestamp;

        // 1. Play Sound (once per batch to avoid noise overload)
        if (!playedSound && audioRef.current) {
          audioRef.current.play().catch(e => console.log('Audio play failed:', e));
          playedSound = true;
        }

        // 2. Show Browser Notification
        if ("Notification" in window && Notification.permission === "granted") {
          if (document.visibilityState !== "visible") {
            const notification = new Notification(`New Message from ${msg.senderName}`, {
              body: msg.content,
              icon: '/favicon.ico',
              tag: msg.conversationId, // Groups by conversation
              renotify: true, // Vibrates/notifies even if tag is same
              timestamp: msg.timestamp,
            } as ExtendedNotificationOptions);

            notification.onclick = () => {
              window.focus();
              notification.close();
            };
          }
        }
      }
    });

    // Advance the "last seen" pointer to the latest message we processed
    lastMessageTimeRef.current = maxTimestamp;
  }, [messages, user, convexUser]);

  return null; // This is a background logic component
}
