import "./globals.css";
import type { Metadata } from "next";
import HeaderController from "@/components/HeaderController";

export const metadata: Metadata = {
  title: "NABA",
  description: "Season VI Stats & Standings",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="/favicon.ico" />
      </head>
      <body>
        <div className="min-h-screen flex flex-col">
          <HeaderController />
          <main className="flex-1">
            {children}
          </main>
        </div>
      </body>
    </html>
  );
}
