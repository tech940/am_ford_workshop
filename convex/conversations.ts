import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

// Get or create a conversation between two users
export const getOrCreateConversation = mutation({
  args: {
    userId1: v.id("users"),
    userId2: v.id("users"),
  },
  handler: async (ctx, args) => {
    // Get all conversations and filter in JavaScript to avoid array indexing issues
    const allConversations = await ctx.db.query("conversations").collect();
    
    const existing = allConversations.find((conv) => {
      const participants = conv.participants;
      return (
        !conv.isGroup && // Only match 1-on-1 chats
        ((participants[0] === args.userId1 && participants[1] === args.userId2) ||
        (participants[0] === args.userId2 && participants[1] === args.userId1))
      );
    });

    if (existing) {
      return existing._id;
    }

    // Create new conversation
    const conversationId = await ctx.db.insert("conversations", {
      participants: [args.userId1, args.userId2],
      isGroup: false,
      createdAt: Date.now(),
    });

    return conversationId;
  },
});

// Create a new group conversation
export const createGroup = mutation({
  args: {
    name: v.string(),
    participantIds: v.array(v.id("users")),
  },
  handler: async (ctx, args) => {
    const conversationId = await ctx.db.insert("conversations", {
      name: args.name,
      participants: args.participantIds,
      isGroup: true,
      createdAt: Date.now(),
    });

    return conversationId;
  },
});

// Get all conversations for a user
export const getUserConversations = query({
  args: {
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    // Get all conversations and filter in JavaScript
    const allConversations = await ctx.db.query("conversations").collect();
    
    const conversations = allConversations.filter((conv) => 
      conv.participants.includes(args.userId)
    );

    // Get other participant info and unread count for each conversation
    const conversationsWithDetails = await Promise.all(
      conversations.map(async (conv) => {
        const otherParticipantId = conv.participants.find(id => id !== args.userId);
        const otherParticipant = otherParticipantId ? await ctx.db.get(otherParticipantId) : null;

        const unreadCount = await ctx.db
          .query("unreadCounts")
          .withIndex("by_user_conversation", (q) =>
            q.eq("userId", args.userId).eq("conversationId", conv._id)
          )
          .first();

        return {
          ...conv,
          otherParticipant: otherParticipant ? {
            _id: otherParticipant._id,
            name: otherParticipant.name,
            avatar: otherParticipant.avatar,
            isOnline: otherParticipant.isOnline,
            lastSeen: otherParticipant.lastSeen,
          } : null,
          unreadCount: unreadCount?.count ?? 0,
        };
      })
    );

    // Sort by last message time
    return conversationsWithDetails.sort((a, b) => {
      const timeA = a.lastMessageTime ?? a.createdAt;
      const timeB = b.lastMessageTime ?? b.createdAt;
      return timeB - timeA;
    });
  },
});

// Get a single conversation by ID
export const getConversation = query({
  args: { conversationId: v.id("conversations") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.conversationId);
  },
});

// Made with Bob
