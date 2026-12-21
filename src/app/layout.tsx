import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";

const geologica = localFont({
  src: "../fonts/geologica-latin-wght-normal.woff2",
  weight: "100 900",
  variable: "--font-geologica",
});

// Only fetched for the cedi sign, which the main Latin file leaves out.
const geologicaExt = localFont({
  src: "../fonts/geologica-latin-ext-wght-normal.woff2",
  weight: "100 900",
  variable: "--font-geologica-ext",
  adjustFontFallback: false,
  declarations: [{ prop: "unicode-range", value: "U+20B5" }],
});

const title = "Beavance: shop Ghana's live sales in one place";
const description =
  "Beavance is a marketplace for vendors who sell live on Facebook, Instagram and TikTok, with prices in Ghana cedi. Opening soon.";

export const metadata: Metadata = {
  metadataBase: new URL("https://beavance.online"),
  title,
  description,
  alternates: { canonical: "/" },
  openGraph: { title, description, url: "/", siteName: "Beavance", locale: "en_GH", type: "website" },
  twitter: { card: "summary_large_image", title, description },
};

export const viewport: Viewport = { themeColor: "#ffffff" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en-GH" className={`${geologica.variable} ${geologicaExt.variable}`}>
      <body>{children}</body>
    </html>
  );
}
