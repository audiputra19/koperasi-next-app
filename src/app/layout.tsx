import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { ToastProvider } from "@/src/context/ToastContext";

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

// warna bar notifikasi (status bar) HP mengikuti tema: light = base-100 putih, dark = base-100 tema dark
export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#161619" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <ToastProvider>
          {children}
        </ToastProvider>
      </body>
    </html>
  );
}
