import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "../globals.css";
import { NextIntlClientProvider } from 'next-intl';
import { getMessages } from 'next-intl/server';

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "J-House | J-House Cuisine",
  description: "J-House Cuisine - Order your favorite food and drinks online from J-House.",
};

import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { ShopStatusBanner } from "@/components/layout/ShopStatusBanner";
import { CartProvider } from "@/context/CartContext";
import { ShopStatusProvider } from "@/context/ShopStatusContext";
import { CartSheet } from "@/components/cart/CartSheet";
import { AuthProvider } from "@/components/auth/AuthProvider";
import { Toaster } from "@/components/ui/sonner";
import { getShopConfig } from "@/actions/shop-config";
import { FloatingLineButton } from "@/components/layout/FloatingLineButton";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";

export default async function RootLayout({
  children,
  params
}: Readonly<{
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}>) {
  const { locale } = await params;
  const messages = await getMessages();
  const shopConfig = await getShopConfig();
  
  return (
    <html lang={locale}>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased flex flex-col min-h-screen`}
      >
        <NextIntlClientProvider messages={messages}>
        <AuthProvider>
          <ShopStatusProvider initialConfig={shopConfig}>
            <CartProvider>
              <Navbar logoUrl={shopConfig?.logoUrl} />
              <ShopStatusBanner />
              <main className="flex-1 pb-16 md:pb-0">
                {children}
              </main>
              <Footer />
              <CartSheet />
              <MobileBottomNav />
              <Toaster />
              <FloatingLineButton />
            </CartProvider>
          </ShopStatusProvider>
        </AuthProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
