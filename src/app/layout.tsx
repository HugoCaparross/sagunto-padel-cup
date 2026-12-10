import type { Metadata } from "next";
import { Anton, Poppins } from "next/font/google";
import "./globals.css";

const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const anton = Anton({
  variable: "--font-anton",
  subsets: ["latin"],
  weight: ["400"],
});

export const metadata: Metadata = {
  title: "Sagunto Padel Cup",
  description: "Plataforma oficial del circuito amateur Sagunto Padel Cup.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={`${poppins.variable} ${anton.variable}`}>
      <body>{children}</body>
    </html>
  );
}
