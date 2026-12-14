import type { Metadata, Viewport } from "next";
import { Fredoka, Nunito } from "next/font/google";
import type { ReactNode } from "react";
import { AppProviders } from "@/components/layout/app-providers";
import { VercelSpeedInsights } from "@/components/layout/vercel-speed-insights";
import { APP_CONFIG } from "@/config/app";
import "./globals.css";

// Downloaded at build time and served from this site, so no runtime font requests.
const heading = Fredoka({ variable: "--font-heading", subsets: ["latin"] });
const body = Nunito({ variable: "--font-body", subsets: ["latin"] });

const SITE_URL = "https://berani-gak.vercel.app";
const OG_IMAGE = {
  url: "/og-image.png",
  width: 1200,
  height: 630,
  alt: "Berani Gak? Truth or Dare, Undercover & Tebak Jidat, game seru buat kumpul bareng",
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: APP_CONFIG.name,
  description: APP_CONFIG.description,
  applicationName: APP_CONFIG.name,
  appleWebApp: { capable: true, title: APP_CONFIG.name, statusBarStyle: "default" },
  openGraph: {
    type: "website",
    url: "/",
    siteName: APP_CONFIG.name,
    title: APP_CONFIG.name,
    description: APP_CONFIG.description,
    locale: "id_ID",
    images: [OG_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title: APP_CONFIG.name,
    description: APP_CONFIG.description,
    images: [OG_IMAGE],
  },
  icons: {
    icon: [{ url: "/icons/icon-192.png", type: "image/png", sizes: "192x192" }],
    apple: "/icons/apple-touch-icon.png",
  },
};

export const viewport: Viewport = {
  themeColor: APP_CONFIG.themeColor,
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id" className={`${heading.variable} ${body.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <AppProviders>{children}</AppProviders>
        <VercelSpeedInsights />
      </body>
    </html>
  );
}
