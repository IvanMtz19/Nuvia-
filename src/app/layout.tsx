import type { Metadata, Viewport } from "next";
import { Geist_Mono, Inter, Plus_Jakarta_Sans } from "next/font/google";
import { PwaRegister } from "@/components/pwa/PwaManager";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Nuvia — Finanzas personales",
    template: "%s | Nuvia",
  },
  description:
    "Administra, proyecta y mejora tus finanzas personales con claridad y control.",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Nuvia",
  },
};

export const viewport: Viewport = {
  themeColor: "#0F352B",
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="es"
      className={`${inter.variable} ${jakarta.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-background text-ink selection:bg-soft selection:text-primary">
        <PwaRegister />
        {children}
      </body>
    </html>
  );
}
