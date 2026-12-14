import type { Metadata } from "next";
import Game from "@/components/Game";

// Poster QR codes point here (/p/1 … /p/13) so Web Analytics can count scans per poster
// as ordinary page views, which every plan records. The page is just today's game.
export const metadata: Metadata = {
  alternates: { canonical: "/" },
  robots: { index: false, follow: true },
};

export default function PosterEntry() {
  return <Game />;
}
