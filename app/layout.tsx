import type { Metadata } from "next";
import { ClerkProvider } from "@clerk/nextjs";
import PlausibleProvider from "next-plausible";
import "./globals.css";

let title = "Vibecode Space - Play 400+ browser games";
let description = "A Netflix-style arcade of browser games made with Phaser. Play 400+ games instantly, free, right in your browser.";
let url = "https://vibecode.space/";
let ogimage = "https://vibecode.space/og-image.png";
let sitename = "Vibecode Space";

export const metadata: Metadata = {
  metadataBase: new URL(url),
  title,
  description,
  icons: {
    icon: "/logo.svg",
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
