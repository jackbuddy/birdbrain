import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Birdbrain: name the city from above",
    short_name: "Birdbrain",
    description: "Three cities a day, seen from above. Every wrong guess pulls the camera back.",
    start_url: "/",
    display: "standalone",
    background_color: "#F1ECE1",
    theme_color: "#F1ECE1",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
    ],
  };
}
