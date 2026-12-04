import type { Metadata } from "next";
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
