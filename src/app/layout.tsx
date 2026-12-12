import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "@/styles/globals.css";
import { RuvexiProvider } from "@/lib/ruvexi-context";

const cormorant = localFont({
  src: [
    {
      path: "./fonts/cormorant-garamond-normal.woff2",
      weight: "400 700",
      style: "normal",
    },
    {
      path: "./fonts/cormorant-garamond-italic.woff2",
      weight: "400 700",
      style: "italic",
    },
  ],
  variable: "--font-serif",
  display: "swap",
});

const jakarta = localFont({
  src: [
    {
      path: "./fonts/plus-jakarta-sans-normal.woff2",
      weight: "400 700",
      style: "normal",
    },
  ],
  variable: "--font-sans",
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: "#F2E7D5",
};

export const metadata: Metadata = {
  title: "Ruvexi Solutions - The Modern Salon & Spa Management Platform",
  description:
    "End-to-end salon management SaaS platform: Point of Sale (POS) billing, appointment calendar, staff commission tracking, salon stock inventory, automated customer follow-ups & branded booking.",
  icons: {
    icon: [
      { url: "/favicon.ico" },
      { url: "/logo.png", type: "image/png" },
    ],
    apple: "/logo.png",
    shortcut: "/favicon.ico",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${cormorant.variable} ${jakarta.variable}`}>
      <body className="min-h-screen bg-[#F2E7D5] text-[#36251D] font-sans selection:bg-[#E4CFB7] selection:text-[#36251D] antialiased">
        <RuvexiProvider>
          {children}
        </RuvexiProvider>
      </body>
    </html>
  );
}
