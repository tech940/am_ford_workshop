"use client";

import { ReactNode } from "react";
import { ConvexProvider, ConvexReactClient } from "convex/react";

// Convex powers the chat + realtime-notification features only. If it isn't
// configured yet (NEXT_PUBLIC_CONVEX_URL missing), we DON'T construct a client
// at all — passing a fake URL makes the Convex client throw a fatal
// "Couldn't parse deployment name" error at runtime. Instead we render children
// straight through; layout.tsx skips the chat components in that case so nothing
// calls a Convex hook without a provider. Run `npx convex dev` to enable it.
const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL;

export const isConvexConfigured = Boolean(convexUrl);

const convex = convexUrl ? new ConvexReactClient(convexUrl) : null;

if (!convexUrl && typeof window !== "undefined") {
  console.warn(
    "[Convex] NEXT_PUBLIC_CONVEX_URL is not set — chat & realtime notifications are disabled. Run `npx convex dev` to enable them."
  );
}

export function ConvexClientProvider({ children }: { children: ReactNode }) {
  if (!convex) return <>{children}</>;
  return <ConvexProvider client={convex}>{children}</ConvexProvider>;
}

// Made with Bob
