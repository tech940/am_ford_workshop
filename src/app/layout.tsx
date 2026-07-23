import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { TopLoader } from "@/components/top-loader";
import { ConvexClientProvider } from "@/components/providers/convex-client-provider";
import { FloatingChatButton } from "@/components/chat/floating-chat-button";
import { NotificationManager } from "@/components/chat/notification-manager";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "AM Ford Operations Dashboard",
  description: "Vehicle workflow management system for AM Ford dealership",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Chat + realtime notifications require Convex. Read the env directly here
  // (NEXT_PUBLIC_* is inlined at build time) rather than importing a flag from
  // the client provider module — a value imported across the server/client
  // boundary comes through as a truthy reference, not the real boolean.
  // Chat is hidden for now (Convex deployment not finalized). Flip back to
  // Boolean(process.env.NEXT_PUBLIC_CONVEX_URL) to re-enable.
  const chatEnabled = false;

  return (
    <html
      lang="en"
      className={`${inter.variable} h-full antialiased`}
    >
      <head />
      <body className="min-h-full flex flex-col">
        <ConvexClientProvider>
          <TopLoader />
          {children}
          {chatEnabled && <FloatingChatButton />}
          {chatEnabled && <NotificationManager />}
        </ConvexClientProvider>
      </body>
    </html>
  );
}
