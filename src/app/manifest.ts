import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Nuvia — Asistente financiero personal",
    short_name: "Nuvia",
    description:
      "Administra, proyecta y mejora tus finanzas personales con claridad y control.",
    start_url: "/",
    display: "standalone",
    background_color: "#F5F6F3",
    theme_color: "#11382D",
    lang: "es",
    icons: [
      {
        src: "/icon",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/apple-icon",
        sizes: "180x180",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/nuvia-512.svg",
        sizes: "512x512",
        type: "image/svg+xml",
        purpose: "maskable",
      },
    ],
  };
}
