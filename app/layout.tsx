import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import { COOKIE_TEMA, leerTema } from "@/lib/tema";
import "./globals.css";

export const metadata: Metadata = {
  title: "KAMCA Plataforma de Operaciones",
  description: "Plataforma de operaciones de la planta Mamonal, Cartagena",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const tema = leerTema((await cookies()).get(COOKIE_TEMA)?.value);
  return (
    <html lang="es" data-tema={tema === "claro" ? "claro" : undefined}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=IBM+Plex+Sans+Condensed:wght@500;600;700&family=IBM+Plex+Sans:wght@400;500;600;700&display=swap"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
