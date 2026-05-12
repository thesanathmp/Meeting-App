import type { Metadata } from "next";
import { Outfit, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from 'sonner';

const outfit = Outfit({
  variable: "--font-outfit",
  subsets: ["latin"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  display: "swap",
});

import { cookies } from "next/headers";

import type { Viewport } from "next";

export const viewport: Viewport = {
  themeColor: "#050505",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export async function generateMetadata(): Promise<Metadata> {
  const cookieStore = await cookies();
  const tenantName = cookieStore.get('tenant_name')?.value;
  
  const baseTitle = "Meeting App";
  const title = tenantName ? `${baseTitle} - ${decodeURIComponent(tenantName)}` : baseTitle;
  
  return {
    title,
    description: "Meeting App",
    appleWebApp: {
      title: "Meeting App",
      statusBarStyle: "black-translucent",
      capable: true,
    },
    icons: {
      icon: "/favicon.ico",
      shortcut: "/favicon.ico",
      apple: "/apple-icon.png",
    },
    manifest: "/manifest.json",
  };
}

import { AuthProvider } from "@/components/providers/AuthProvider";
import { TitleManager } from "@/components/TitleManager";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${outfit.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col font-sans">
        <AuthProvider>
          <TitleManager />
          {children}
        </AuthProvider>
        <Toaster theme="dark" position="top-center" expand={true} richColors />
      </body>
    </html>
  );
}
