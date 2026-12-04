import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "FinanceView — Haushaltsplanung",
  description: "Gemeinsame Finanzplanung für zwei Personen und mehrere Gemeinschaftskonten.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="de"><body>{children}</body></html>;
}
