import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

// Create or update user from Clerk
export const syncUser = mutation({
  args: {
    clerkId: v.string(),
    name: v.string(),
    email: v.string(),
    avatar: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    try {
      const existing = await ctx.db
        .query("users")
        .withIndex("by_clerk_id", (q) => q.eq("clerkId", args.clerkId))
        .first();

      if (existing) {
        await ctx.db.patch(existing._id, {
          name: args.name,
          email: args.email,
          avatar: args.avatar,
          isOnline: true,
          lastSeen: Date.now(),
        });
        return existing._id;
      }

      const userId = await ctx.db.insert("users", {
        clerkId: args.clerkId,
        name: args.name,
        email: args.email,
        avatar: args.avatar,
        isOnline: true,
        lastSeen: Date.now(),
      });

      return userId;
    } catch (e) {
      console.error("[SYNC_USER] Error:", e);
      throw new Error("Failed to sync user data");
    }
  },
});

// Reconcile the whole team directory in one shot: upsert everyone in `members`
// and DELETE any user who is no longer a member. This is the authoritative sync
// — it prevents stale users (e.g. synced from a previous/old database) from
// lingering in the directory forever, which plain syncUser (add-only) cannot.
export const syncTeam = mutation({
  args: {
    members: v.array(
      v.object({
        clerkId: v.string(),
        name: v.string(),
        email: v.string(),
        avatar: v.optional(v.string()),
      })
    ),
  },
  handler: async (ctx, args) => {
    const keep = new Set(args.members.map((m) => m.clerkId));

    // Upsert current members.
    for (const m of args.members) {
      const existing = await ctx.db
        .query("users")
        .withIndex("by_clerk_id", (q) => q.eq("clerkId", m.clerkId))
        .first();
      if (existing) {
        await ctx.db.patch(existing._id, {
          name: m.name,
          email: m.email,
          avatar: m.avatar,
        });
      } else {
        await ctx.db.insert("users", {
          clerkId: m.clerkId,
          name: m.name,
          email: m.email,
          avatar: m.avatar,
          isOnline: false,
          lastSeen: Date.now(),
        });
      }
    }

    // Remove anyone who is no longer part of the team.
    const all = await ctx.db.query("users").collect();
    for (const u of all) {
      if (!keep.has(u.clerkId)) {
        await ctx.db.delete(u._id);
      }
    }
  },
});

// Get user by Clerk ID
export const getUserByClerkId = query({
  args: {
    clerkId: v.string(),
  },
  handler: async (ctx, args) => {
    try {
      return await ctx.db
        .query("users")
        .withIndex("by_clerk_id", (q) => q.eq("clerkId", args.clerkId))
        .first();
    } catch (e) {
      return null;
    }
  },
});

// Get all users
export const getAllUsers = query({
  args: {},
  handler: async (ctx) => {
    try {
      return await ctx.db.query("users").collect();
    } catch (e) {
      return [];
    }
  },
});

// Update user online status
export const updateOnlineStatus = mutation({
  args: {
    userId: v.id("users"),
    isOnline: v.boolean(),
  },
  handler: async (ctx, args) => {
    try {
      await ctx.db.patch(args.userId, {
        isOnline: args.isOnline,
        lastSeen: Date.now(),
      });
    } catch (e) {}
  },
});

// Get online users
export const getOnlineUsers = query({
  args: {},
  handler: async (ctx) => {
    try {
      return await ctx.db
        .query("users")
        .withIndex("by_online", (q) => q.eq("isOnline", true))
        .collect();
    } catch (e) {
      return [];
    }
  },
});

// Delete a user by email (cleanup utility)
// Hardened to prevent any possible server crash
export const deleteUserByEmail = mutation({
  args: { email: v.string() },
  handler: async (ctx, args) => {
    try {
      if (!args.email || args.email === "") return;
      
      const user = await ctx.db
        .query("users")
        .withIndex("by_email", (q) => q.eq("email", args.email))
        .first();
      
      if (user) {
        await ctx.db.delete(user._id);
      }
    } catch (e) {
      // Silently catch all errors for this non-critical utility
      console.error("[DELETE_USER_BY_EMAIL] Error:", e);
    }
  },
});
