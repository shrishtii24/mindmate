import type { Metadata, Viewport } from "next";
import "./globals.css";
import PWARegister from "./PWARegister";
export const metadata: Metadata = {
  title: "MINDMATE — Your wellness companion",
  description: "A thoughtful AI-powered emotional wellness companion.",
  manifest: "/manifest.json",
  appleWebApp: { capable: true, statusBarStyle: "black-translucent", title: "MINDMATE" }
};
export const viewport: Viewport = { themeColor: "#101323", width: "device-width", initialScale: 1 };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body><PWARegister />{children}</body></html>;
}
