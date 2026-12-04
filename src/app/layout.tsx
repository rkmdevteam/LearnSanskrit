import type { Metadata, Viewport } from "next";
import { Noto_Sans_Devanagari } from "next/font/google";
import PwaRegister from "@/components/PwaRegister";
import { asset } from "@/lib/paths";
import "./globals.css";

const devanagari = Noto_Sans_Devanagari({
  subsets: ["devanagari", "latin"],
  weight: ["400", "600", "700"],
  variable: "--font-devanagari",
});

export const metadata: Metadata = {
  title: "Learn Sanskrit",
  description: "Learn Sanskrit through read-along stories",
  manifest: asset("/manifest.webmanifest"),
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "संस्कृतम्",
  },
  icons: {
    apple: asset("/icons/apple-touch-icon.png"),
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#1e8e3e",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${devanagari.variable} antialiased`}>
        {children}
        <PwaRegister />
      </body>
    </html>
  );
}
