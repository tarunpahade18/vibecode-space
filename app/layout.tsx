import type { Metadata } from "next";
import { ClerkProvider } from "@clerk/nextjs";
import PlausibleProvider from "next-plausible";
import "./globals.css";

let title = "vibecode.space - AI-Powered App Builder";
let description = "Turn your idea into a working app with AI. React, Next.js, Vue, Svelte, Astro, and more.";
let url = "https://vibecode.space/";
let ogimage = "https://vibecode.space/og-image.png";
let sitename = "vibecode.space";

export const metadata: Metadata = {
  metadataBase: new URL(url),
  title,
  description,
  icons: {
    icon: "/favicon.ico",
  },
  openGraph: {
    images: [ogimage],
    title,
    description,
    url: url,
    siteName: sitename,
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    images: [ogimage],
    title,
    description,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ClerkProvider>
      <html lang="en" className="h-full">
        <head>
          <PlausibleProvider domain="vibecode.space" />
        </head>

        {children}
      </html>
    </ClerkProvider>
  );
}
