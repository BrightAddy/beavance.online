import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";

const funnelDisplay = localFont({
  src: "../fonts/funnel-display-latin-wght-normal.woff2",
  weight: "300 800",
  variable: "--font-funnel-display",
});

const funnelSans = localFont({
  src: "../fonts/funnel-sans-latin-wght-normal.woff2",
  weight: "300 800",
  variable: "--font-funnel-sans",
});

// Only fetched for the cedi sign, which Funnel does not have.
const cedi = localFont({
  src: "../fonts/geologica-latin-ext-wght-normal.woff2",
  weight: "100 900",
  variable: "--font-cedi",
  adjustFontFallback: false,
  declarations: [{ prop: "unicode-range", value: "U+20B5" }],
});

const title = "Beavance: seen it live? Buy it here.";
const description =
  "Beavance is a marketplace for vendors who sell live on Facebook, Instagram and TikTok, with prices in Ghana cedi. Opening soon.";

export const metadata: Metadata = {
  metadataBase: new URL("https://beavance.online"),
  title: { default: title, template: "%s | Beavance" },
  description,
  alternates: { canonical: "/" },
  openGraph: { title, description, url: "/", siteName: "Beavance", locale: "en_GH", type: "website" },
  twitter: { card: "summary_large_image", title, description },
};

export const viewport: Viewport = { themeColor: "#0a5a3a" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en-GH" data-scroll-behavior="smooth" className={`${funnelDisplay.variable} ${funnelSans.variable} ${cedi.variable}`}>
      <body>{children}</body>
    </html>
  );
}
