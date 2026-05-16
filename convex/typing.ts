
import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

// Set typing status for a user in a conversation
export const setTypingStatus = mutation({
  args: {
    userId: v.id("users"),
    conversationId: v.id("conversations"),
    isTyping: v.boolean(),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("typingIndicators")
      .withIndex("by_user_conversation", (q) =>
        q.eq("userId", args.userId).eq("conversationId", args.conversationId)
      )
      .first();

    if (args.isTyping) {
      if (existing) {
        await ctx.db.patch(existing._id, { lastUpdated: Date.now() });
      } else {
        await ctx.db.insert("typingIndicators", {
          userId: args.userId,
          conversationId: args.conversationId,
          lastUpdated: Date.now(),
        });
      }
    } else {
      if (existing) {
        await ctx.db.delete(existing._id);
      }
    }
  },
});

// Get all users typing in a conversation
export const getTypingUsers = query({
  args: {
    conversationId: v.id("conversations"),
    currentUserId: v.id("users"),
  },
  handler: async (ctx, args) => {
    const threshold = Date.now() - 5000; // 5 seconds timeout
    
    const typing = await ctx.db
      .query("typingIndicators")
      .withIndex("by_conversation", (q) => q.eq("conversationId", args.conversationId))
      .filter((q) => q.gt(q.field("lastUpdated"), threshold))
      .collect();

    const otherTyping = typing.filter((t) => t.userId !== args.currentUserId);
    
    // Get user names for those typing
    return await Promise.all(
      otherTyping.map(async (t) => {
        const user = await ctx.db.get(t.userId);
        return user?.name || "Someone";
      })
    );
  },
});

// Made with Bob
