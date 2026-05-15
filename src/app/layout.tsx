import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { Playfair_Display } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/sonner";
import { Providers } from "@/components/Providers";
import { ServiceWorkerRegistrar } from "@/components/ServiceWorkerRegistrar";

const inter = Inter({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800", "900"],
  style: ["normal", "italic"],
});

export const viewport: Viewport = {
  themeColor: "#D4AF37",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export const metadata: Metadata = {
  title: "De l'Homme à Dieu - Plateforme d'Apprentissage de la Kabbale",
  description:
    "Explorez la sagesse kabbalistique à travers l'Arbre séphirotique, les hiérarchies angéliques et les enseignements de la tradition. Apprenez, méditez et progressez sur le chemin de la connaissance.",
  keywords: [
    "Kabbale",
    "Arbre séphirotique",
    "Séphiroth",
    "Kéther",
    "Hiérarchies angéliques",
    "Spiritualité",
    "Ésotérisme",
    "De l'Homme à Dieu",
  ],
  authors: [{ name: "De l'Homme à Dieu" }],
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Kabbale",
  },
  openGraph: {
    title: "De l'Homme à Dieu - Plateforme d'Apprentissage de la Kabbale",
    description:
      "Explorez la sagesse kabbalistique à travers l'Arbre séphirotique et les hiérarchies angéliques.",
    type: "website",
  },
  icons: {
    icon: [
      { url: "/logo.svg", type: "image/svg+xml" },
      { url: "/logo-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: [
      { url: "/logo-192.png", sizes: "192x192", type: "image/png" },
      { url: "/logo-512.png", sizes: "512x512", type: "image/png" },
    ],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr" suppressHydrationWarning>
      <body
        className={`${inter.variable} ${playfair.variable} antialiased bg-background text-foreground`}
      >
        <Providers>
          {children}
          <Toaster />
          <ServiceWorkerRegistrar />
        </Providers>
      </body>
    </html>
  );
}
