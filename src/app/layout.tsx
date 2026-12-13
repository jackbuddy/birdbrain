import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, IBM_Plex_Mono } from "next/font/google";
import { preconnect } from "react-dom";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";

const display = Bricolage_Grotesque({
  variable: "--font-display",
  subsets: ["latin", "latin-ext"],
  axes: ["opsz", "wdth"],
});

const mono = IBM_Plex_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  title: "Birdbrain: name the city from above",
  description:
    "A daily game of aerial observation. Three cities, seen from above. Each wrong guess pulls the camera back.",
};

export const viewport: Viewport = {
  themeColor: "#F1ECE1",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  // Live satellite imagery comes straight from MapTiler; open the connection early.
  if (process.env.NEXT_PUBLIC_MAPTILER_KEY) preconnect("https://api.maptiler.com", { crossOrigin: "anonymous" });
  return (
    <html lang="en" className={`${display.variable} ${mono.variable}`}>
      <body>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
