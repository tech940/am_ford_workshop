import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

// Send a new message
export const sendMessage = mutation({
  args: {
    conversationId: v.id("conversations"),
    senderId: v.id("users"),
    content: v.string(),
  },
  handler: async (ctx, args) => {
    const messageId = await ctx.db.insert("messages", {
      conversationId: args.conversationId,
      senderId: args.senderId,
      content: args.content,
      timestamp: Date.now(),
      isRead: false,
    });

    // Update conversation's last message
    await ctx.db.patch(args.conversationId, {
      lastMessage: args.content,
      lastMessageTime: Date.now(),
    });

    // Update unread counts for other participants
    const conversation = await ctx.db.get(args.conversationId);
    if (conversation) {
      for (const participantId of conversation.participants) {
        if (participantId !== args.senderId) {
          const existing = await ctx.db
            .query("unreadCounts")
            .withIndex("by_user_conversation", (q) =>
              q.eq("userId", participantId).eq("conversationId", args.conversationId)
            )
            .first();

          if (existing) {
            await ctx.db.patch(existing._id, {
              count: (existing.count || 0) + 1,
            });
          } else {
            await ctx.db.insert("unreadCounts", {
              userId: participantId,
              conversationId: args.conversationId,
              count: 1,
            });
          }
        }
      }
    }

    return messageId;
  },
});

// Get messages for a conversation
export const getMessages = query({
  args: {
    conversationId: v.id("conversations"),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const limit = args.limit ?? 50;
    
    const messages = await ctx.db
      .query("messages")
      .withIndex("by_conversation_timestamp", (q) => q.eq("conversationId", args.conversationId))
      .order("desc")
      .take(limit);

    // Get sender info for each message
    const messagesWithSenders = await Promise.all(
      messages.map(async (message) => {
        const sender = await ctx.db.get(message.senderId);
        return {
          ...message,
          sender: sender ? {
            _id: sender._id,
            name: sender.name,
            avatar: sender.avatar,
          } : null,
        };
      })
    );

    return messagesWithSenders.reverse();
  },
});

// Mark messages as read
export const markAsRead = mutation({
  args: {
    conversationId: v.id("conversations"),
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    // Get all messages in this conversation not sent by this user
    const allMessages = await ctx.db
      .query("messages")
      .withIndex("by_conversation_timestamp", (q) => q.eq("conversationId", args.conversationId))
      .collect();

    const messages = allMessages.filter(m => !m.isRead && m.senderId !== args.userId);

    // Mark them as read
    for (const message of messages) {
      await ctx.db.patch(message._id, {
        isRead: true,
        readAt: Date.now(),
      });
    }

    // Reset unread count
    const unreadCount = await ctx.db
      .query("unreadCounts")
      .withIndex("by_user_conversation", (q) =>
        q.eq("userId", args.userId).eq("conversationId", args.conversationId)
      )
      .first();

    if (unreadCount) {
      await ctx.db.patch(unreadCount._id, { count: 0 });
    }
  },
});

// Get total unread count for a user
export const getUnreadCount = query({
  args: {
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    try {
      const unreadCounts = await ctx.db
        .query("unreadCounts")
        .withIndex("by_user", (q) => q.eq("userId", args.userId))
        .collect();

      return unreadCounts.reduce((total, item) => total + (item.count || 0), 0);
    } catch (e) {
      return 0;
    }
  },
});

// Get actual unread messages for notifications
export const getUnreadMessagesForUser = query({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    try {
      // 1. Get unread counts for this user
      const allCounts = await ctx.db
        .query("unreadCounts")
        .withIndex("by_user", (q) => q.eq("userId", args.userId))
        .collect();
      
      const validUnreadCounts = allCounts
        .filter(uc => (uc.count || 0) > 0 && uc.conversationId)
        .slice(0, 10); // Extreme safety limit

      if (validUnreadCounts.length === 0) return [];

      const results = [];
      
      for (const uc of validUnreadCounts) {
        try {
          // Verify conversation exists
          const conv = await ctx.db.get(uc.conversationId);
          if (!conv) continue;

          const lastMessage = await ctx.db
            .query("messages")
            .withIndex("by_conversation_timestamp", (q) => q.eq("conversationId", uc.conversationId))
            .order("desc")
            .first();

          if (lastMessage && !lastMessage.isRead && lastMessage.senderId !== args.userId) {
            const sender = await ctx.db.get(lastMessage.senderId);
            results.push({
              _id: lastMessage._id,
              content: lastMessage.content || "New message",
              timestamp: lastMessage.timestamp,
              senderName: sender?.name || "Someone",
              conversationId: lastMessage.conversationId,
            });
          }
        } catch (innerError) {
          // Silently skip corrupted records
        }
      }

      return results;
    } catch (e) {
      return [];
    }
  },
});
