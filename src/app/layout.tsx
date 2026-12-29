import type { Metadata } from "next";
import { DM_Sans } from "next/font/google";
import "./globals.css";

// DM Sans em títulos e textos (identidade verde do Granelado).
const dm = DM_Sans({ variable: "--font-dm", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Granelado",
  description: "Controle de estoque de produtos vendidos fracionados",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={dm.variable}>
      <body>{children}</body>
    </html>
  );
}
