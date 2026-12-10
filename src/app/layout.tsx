import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { ToastProvider } from "@/src/context/ToastContext";
import { cookies } from "next/headers";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: "Koperasi Karyawan",
  description: "Aplikasi Koperasi Karyawan Sarandi",
  applicationName: "Koperasi Karyawan",
  // nama aplikasi saat di-install / ditambahkan ke layar utama iPhone
  appleWebApp: {
    capable: true,
    title: "Koperasi Karyawan",
    statusBarStyle: "default",
  },
};

// tema pilihan pengguna (Akun Saya → Tampilan), disimpan per perangkat. Kosong/"system" = ikut perangkat.
async function bacaTema() {
  const tema = (await cookies()).get("kopsa-tema")?.value;
  return tema === "light" || tema === "dark" ? tema : undefined;
}

// sama dengan ATRIBUT_TEMA di components/common/PilihTema.tsx ("terang", bukan "light": lihat penjelasan di sana)
const temaHtml: Record<string, string | undefined> = { light: "terang", dark: "dark", system: undefined };

// warna bar notifikasi (status bar) HP mengikuti tema: light = base-100 putih, dark = base-100 tema dark
export async function generateViewport(): Promise<Viewport> {
  const tema = await bacaTema();
  const warna = (gelap: boolean) => (gelap ? "#161619" : "#ffffff");
  return {
    themeColor: [
      { media: "(prefers-color-scheme: light)", color: warna(tema === "dark") },
      { media: "(prefers-color-scheme: dark)", color: warna(tema !== "light") },
    ],
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} h-full antialiased`}
      data-theme={temaHtml[(await bacaTema()) ?? "system"]}
    >
      <body className="min-h-full flex flex-col">
        <ToastProvider>
          {children}
        </ToastProvider>
      </body>
    </html>
  );
}
