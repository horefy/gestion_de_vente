import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/sonner";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "MarketZone - Your Premier Online Marketplace",
  description: "Shop from thousands of sellers. Find the best deals on electronics, fashion, home & garden, and more. Free shipping on orders over 250,000 MGA.",
  keywords: ["marketplace", "online shopping", "electronics", "fashion", "home", "deals", "multi-vendor"],
  icons: {
    icon: "https://z-cdn.chatglm.cn/z-ai/static/logo.svg",
  },
  openGraph: {
    title: "MarketZone - Your Premier Online Marketplace",
    description: "Shop from thousands of sellers. Find the best deals on electronics, fashion, home & garden, and more.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
      >
        {children}
        <Toaster position="top-right" richColors />
      </body>
    </html>
  );
}
