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
          <FloatingChatButton />
          <NotificationManager />
        </ConvexClientProvider>
      </body>
    </html>
  );
}
