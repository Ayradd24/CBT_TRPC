import type { Metadata } from "next";
import { Commissioner, Mona_Sans, Source_Code_Pro } from "next/font/google";
import { Providers } from "@/components/Providers";
import "./globals.css";

const monaSans = Mona_Sans({
  subsets: ["latin"],
  weight: ["600"],
  variable: "--font-mona-sans",
  display: "swap",
});

const commissioner = Commissioner({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-commissioner",
  display: "swap",
});

const sourceCodePro = Source_Code_Pro({
  subsets: ["latin"],
  weight: ["500", "600"],
  variable: "--font-source-code-pro",
  display: "swap",
});

export const metadata: Metadata = {
  title: "(Nama & Logo) — Platform Ujian & Kelas",
  description:
    "Platform ujian berbasis komputer (CBT) dan manajemen kelas dengan Next.js dan tRPC.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={`${monaSans.variable} ${commissioner.variable} ${sourceCodePro.variable}`}
    >
      <body className="min-h-screen bg-white text-[#1a1b23]">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
