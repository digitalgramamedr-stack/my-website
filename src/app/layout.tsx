import type { Metadata } from "next";
import Script from "next/script";
import "./globals.css";
import LayoutChrome from "@/components/LayoutChrome";
import AIChatbot from "@/components/AIChatbot";
import { LanguageProvider } from "@/components/i18n/LanguageProvider";

export const metadata: Metadata = {
  title: "ഡിജിറ്റൽ ഗ്രാമം CSC (Digital Gramam) | Citizen Services, Franchise & B2B Partner Network",
  description:
    "Digital Gramam CSC Edakkalathur HQ — Kerala e-District, K-SMART, Passport, PAN, Scholarships, DigiPrint & Franchise Partner Network.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const botpressInjectUrl = process.env.NEXT_PUBLIC_BOTPRESS_INJECT_URL;
  const botpressConfigUrl = process.env.NEXT_PUBLIC_BOTPRESS_CONFIG_URL;

  return (
    <html lang="ml">
      <head>
        <link rel="icon" type="image/png" href="/assets/dg-logo.png" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Noto+Sans+Malayalam:wght@400;500;600;700;800&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="font-sans min-h-screen flex flex-col">
        <LanguageProvider>
          <LayoutChrome>{children}</LayoutChrome>
        </LanguageProvider>

        {/* Built-in 3D AI Mascot Chatbot (disabled only if Botpress scripts are explicitly set) */}
        {!botpressInjectUrl && <AIChatbot />}

        {/* Optional Botpress Webchat integration preserved if configured in .env */}
        {botpressInjectUrl && (
          <Script src={botpressInjectUrl} strategy="afterInteractive" />
        )}
        {botpressConfigUrl && (
          <Script src={botpressConfigUrl} strategy="afterInteractive" />
        )}
      </body>
    </html>
  );
}
