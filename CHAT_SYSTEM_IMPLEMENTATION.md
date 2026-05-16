# WhatsApp-Style Chat System Implementation Plan

## Overview
Implementing a real-time chat system for AM Ford Dashboard users using Convex + Clerk for authentication and WebSockets for real-time messaging.

## Technology Stack
- **Convex**: Backend-as-a-Service with real-time database and WebSocket support
- **Clerk**: Authentication and user management
- **React**: Frontend UI components
- **TypeScript**: Type safety

## Features to Implement

### 1. Floating Chat Button
- **Position**: Fixed position, draggable
- **Badge**: Unread message count
- **Visibility**: Visible on all pages
- **Design**: WhatsApp-style green button with chat icon

### 2. Chat Interface
- **Layout**: WhatsApp-style conversation list
- **Features**:
  - List of conversations with users
  - Unread message indicators
  - Last message preview
  - Timestamp
  - User avatars
  - Online status indicators

### 3. Conversation View
- **Features**:
  - Message bubbles (sent/received)
  - Timestamps
  - Read receipts
  - Typing indicators
  - Message input with send button
  - Emoji support
  - File attachments (optional)

### 4. Real-time Updates
- **WebSocket Connection**: Via Convex
- **Live Updates**:
  - New messages appear instantly
  - Typing indicators
  - Online/offline status
  - Read receipts

## Implementation Steps

### Phase 1: Setup (30 minutes)
1. Install Convex CLI and dependencies
2. Initialize Convex project
3. Install and configure Clerk
4. Setup authentication flow
5. Create Convex schema for messages and conversations

### Phase 2: Backend (45 minutes)
1. Create Convex functions:
   - `sendMessage`
   - `getConversations`
   - `getMessages`
   - `markAsRead`
   - `getUserStatus`
2. Setup real-time subscriptions
3. Implement message queries with pagination

### Phase 3: UI Components (60 minutes)
1. Create FloatingChatButton component
2. Create ChatPanel component
3. Create ConversationList component
4. Create MessageThread component
5. Create MessageInput component
6. Implement drag functionality for chat button

### Phase 4: Integration (30 minutes)
1. Add chat button to root layout
2. Connect Convex provider
3. Setup Clerk authentication
4. Test real-time messaging
5. Add unread count logic

### Phase 5: Styling (30 minutes)
1. WhatsApp-style design
2. Responsive layout
3. Animations and transitions
4. Ford brand colors integration

## File Structure
```
am-ford-v2/
├── convex/
│   ├── _generated/
│   ├── schema.ts
│   ├── messages.ts
│   ├── conversations.ts
│   └── users.ts
├── src/
│   ├── components/
│   │   ├── chat/
│   │   │   ├── floating-chat-button.tsx
│   │   │   ├── chat-panel.tsx
│   │   │   ├── conversation-list.tsx
│   │   │   ├── message-thread.tsx
│   │   │   ├── message-input.tsx
│   │   │   └── user-avatar.tsx
│   ├── providers/
│   │   ├── convex-provider.tsx
│   │   └── clerk-provider.tsx
│   └── hooks/
│       ├── use-chat.ts
│       └── use-draggable.ts
```

## Convex Schema
```typescript
// convex/schema.ts
import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  users: defineTable({
    clerkId: v.string(),
    name: v.string(),
    email: v.string(),
    avatar: v.optional(v.string()),
    isOnline: v.boolean(),
    lastSeen: v.number(),
  }).index("by_clerk_id", ["clerkId"]),

  conversations: defineTable({
    participants: v.array(v.id("users")),
    lastMessage: v.optional(v.string()),
    lastMessageTime: v.optional(v.number()),
    createdAt: v.number(),
  }),

  messages: defineTable({
    conversationId: v.id("conversations"),
    senderId: v.id("users"),
    content: v.string(),
    timestamp: v.number(),
    isRead: v.boolean(),
    readAt: v.optional(v.number()),
  })
    .index("by_conversation", ["conversationId"])
    .index("by_sender", ["senderId"]),

  unreadCounts: defineTable({
    userId: v.id("users"),
    conversationId: v.id("conversations"),
    count: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_conversation", ["conversationId"]),
});
```

## Environment Variables Needed
```env
# Convex
NEXT_PUBLIC_CONVEX_URL=https://your-project.convex.cloud

# Clerk
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...
```

## Key Features Implementation

### Draggable Chat Button
```typescript
const useDraggable = () => {
  const [position, setPosition] = useState({ x: window.innerWidth - 100, y: window.innerHeight - 100 });
  const [isDragging, setIsDragging] = useState(false);
  
  // Drag logic implementation
  return { position, isDragging, handlers };
};
```

### Unread Count Badge
```typescript
const unreadCount = useQuery(api.messages.getUnreadCount, { userId });
```

### Real-time Message Updates
```typescript
const messages = useQuery(api.messages.getMessages, { conversationId });
// Automatically updates when new messages arrive
```

## Testing Checklist
- [ ] User can see chat button on all pages
- [ ] Chat button is draggable
- [ ] Unread count displays correctly
- [ ] Clicking button opens chat panel
- [ ] Can see list of conversations
- [ ] Can send messages
- [ ] Messages appear in real-time
- [ ] Typing indicators work
- [ ] Read receipts update
- [ ] Online status shows correctly
- [ ] Works across multiple tabs/devices

## Estimated Time: 3-4 hours total

---
**Implementation Date**: May 14, 2026
**Developer**: Bob