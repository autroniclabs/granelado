import type { Metadata } from "next";
import { Barlow, Inter } from "next/font/google";
import "./globals.css";

// Títulos e números em Barlow; textos em Inter (identidade industrial do Granelado).
const barlow = Barlow({
  variable: "--font-barlow",
  subsets: ["latin"],
  weight: ["600", "700", "800", "900"],
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Granelado",
  description: "Controle de estoque de produtos vendidos fracionados",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${barlow.variable} ${inter.variable}`}>
      <body>{children}</body>
    </html>
  );
}
