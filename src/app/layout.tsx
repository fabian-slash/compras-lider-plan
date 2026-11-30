import type { Metadata, Viewport } from "next";
import {
  Fraunces,
  Plus_Jakarta_Sans,
  Caveat,
  Barlow_Condensed,
} from "next/font/google";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-sans-ui",
  subsets: ["latin"],
});

const fraunces = Fraunces({
  variable: "--font-serif-display",
  subsets: ["latin"],
});

const caveat = Caveat({
  variable: "--font-handwriting",
  subsets: ["latin"],
  weight: ["600", "700"],
});

const barlowCondensed = Barlow_Condensed({
  variable: "--font-condensed",
  subsets: ["latin"],
  weight: ["600", "700"],
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#2A444A",
};

export const metadata: Metadata = {
  title: "Hogar Central · Liz & Fabián",
  description:
    "Panel todo-en-uno de alimentación saludable, compras en Líder Express, calculadora en vivo y control financiero.",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Plan Sano",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="es-CL"
      className={`${plusJakarta.variable} ${fraunces.variable} ${caveat.variable} ${barlowCondensed.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#F1EAE0] text-[#1E282A]">
        {children}
      </body>
    </html>
  );
}
