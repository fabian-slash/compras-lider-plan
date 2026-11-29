import type { Metadata, Viewport } from "next";
import { Fraunces, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-sans-ui",
  subsets: ["latin"],
});

const fraunces = Fraunces({
  variable: "--font-serif-display",
  subsets: ["latin"],
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#263D36",
};

export const metadata: Metadata = {
  title: "Líder & Plan Sano · Fabián y Liz",
  description:
    "Compras inteligentes en Líder Express, calculadora en vivo de precios reales, catálogo por categorías y planificador de comidas saludables.",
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
      className={`${plusJakarta.variable} ${fraunces.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#F7F3EB] text-[#1F2D28]">
        {children}
      </body>
    </html>
  );
}
