'use client';

import logo from '@/public/images/koperasi-logo.jpg';
import { Ban, CheckCircle2, ShieldCheck } from "lucide-react";
import Image from "next/image";
import { ReactNode, useEffect, useState } from "react";

interface SatuTabProps {
    children: ReactNode;
    aktif?: boolean; // false = boleh banyak tab (diatur per role di Pengaturan → Hak Akses)
}

const NAMA_KUNCI = "kopsa-satu-tab";

// Aplikasi hanya boleh terbuka di 1 tab / jendela (tab Chrome & aplikasi yang di-install saling mengenali).
// Pakai Web Locks API: tab pertama memegang kunci (otomatis lepas saat tab ditutup), tab berikutnya hanya peringatan.
export default function SatuTab({ children, aktif = true }: SatuTabProps) {
    const [status, setStatus] = useState<"cek" | "aktif" | "diblokir">(aktif ? "cek" : "aktif");

    useEffect(() => {
        if (!aktif) return;
        // browser lama tanpa Web Locks: tidak dibatasi
        if (typeof navigator === "undefined" || !navigator.locks) {
            Promise.resolve().then(() => setStatus("aktif"));
            return;
        }

        let selesai = false;
        let lepasKunci: (() => void) | null = null;
        const tahanKunci = () => {
            if (selesai) return Promise.resolve();
            setStatus("aktif");
            return new Promise<void>((resolve) => { lepasKunci = resolve; });
        };

        // tunggu kunci sebentar (bukan ifAvailable): saat kembali (Back) dari halaman laporan/struk,
        // kunci tab ini sendiri bisa belum selesai dilepas -> jangan langsung dianggap tab kedua
        const batal = new AbortController();
        const batasTunggu = setTimeout(() => batal.abort(), 2000);

        navigator.locks.request(NAMA_KUNCI, { signal: batal.signal }, () => {
            clearTimeout(batasTunggu);
            return tahanKunci();
        }).catch(() => {
            // tab kedua diblokir total, hanya peringatan (tidak aktif sendiri walau tab pertama ditutup)
            if (!selesai) setStatus("diblokir");
        });

        return () => {
            selesai = true;
            clearTimeout(batasTunggu);
            batal.abort();
            lepasKunci?.();
        };
    }, [aktif]);

    if (status === "cek") return null;

    if (status === "diblokir") {
        return (
            <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-base-200 p-4 sm:p-6">
                {/* hiasan latar */}
                <div className="pointer-events-none absolute -top-32 -left-32 h-80 w-80 rounded-full bg-primary/15 blur-3xl" />
                <div className="pointer-events-none absolute -bottom-32 -right-32 h-80 w-80 rounded-full bg-blue-400/15 blur-3xl" />

                <div className="relative w-full max-w-md overflow-hidden rounded-2xl border border-base-300 bg-base-100 shadow-xl">
                    <div className="h-1.5 bg-linear-to-r from-primary to-blue-400" />

                    <div className="px-6 pt-6 pb-7 text-center sm:px-8">
                        <div className="flex items-center justify-center gap-2">
                            <Image src={logo} alt="Logo Koperasi" width={28} className="rounded-md" priority />
                            <span className="text-sm font-semibold tracking-wide text-base-content/70">
                                Koperasi Karyawan
                            </span>
                        </div>

                        {/* ilustrasi: jendela pertama aktif, jendela kedua ditolak */}
                        <div className="relative mx-auto mt-7 mb-6 h-32 w-44">
                            <div className="absolute top-0 left-0 h-24 w-32 rounded-xl border border-base-300 bg-base-100 shadow-md">
                                <div className="flex gap-1 border-b border-base-300 px-2 py-1.5">
                                    <span className="h-1.5 w-1.5 rounded-full bg-primary/60" />
                                    <span className="h-1.5 w-1.5 rounded-full bg-primary/40" />
                                    <span className="h-1.5 w-1.5 rounded-full bg-primary/20" />
                                </div>
                                <div className="flex h-[calc(100%-22px)] items-center justify-center">
                                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-linear-to-br from-primary to-blue-400 text-primary-content shadow-md shadow-primary/25">
                                        <CheckCircle2 size={22} />
                                    </span>
                                </div>
                            </div>
                            <div className="absolute right-0 bottom-0 h-24 w-32 rounded-xl border border-base-300 bg-base-200 shadow-lg">
                                <div className="flex gap-1 border-b border-base-300 px-2 py-1.5">
                                    <span className="h-1.5 w-1.5 rounded-full bg-base-content/20" />
                                    <span className="h-1.5 w-1.5 rounded-full bg-base-content/20" />
                                    <span className="h-1.5 w-1.5 rounded-full bg-base-content/20" />
                                </div>
                                <div className="flex h-[calc(100%-22px)] items-center justify-center">
                                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-base-300 text-base-content/50">
                                        <Ban size={22} />
                                    </span>
                                </div>
                            </div>
                        </div>

                        <h1 className="text-xl font-bold">Aplikasi Sudah Terbuka</h1>
                        <p className="mt-2 text-sm leading-relaxed text-base-content/70">
                            Aplikasi Koperasi sedang digunakan di tab atau jendela lain. Demi keamanan data
                            transaksi, aplikasi hanya dapat dibuka di <b className="text-base-content">satu tab</b>.
                        </p>

                        <div className="mt-5 space-y-2.5 rounded-xl bg-base-200 p-4 text-left text-sm">
                            <div className="flex items-start gap-3">
                                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-content">1</span>
                                <span>Kembali ke tab atau jendela aplikasi yang sudah terbuka.</span>
                            </div>
                            <div className="flex items-start gap-3">
                                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-content">2</span>
                                <span>Tutup tab ini.</span>
                            </div>
                        </div>

                        <div className="mt-5 flex items-center justify-center gap-2 text-xs text-base-content/50">
                            <ShieldCheck size={14} />
                            <span>Mencegah transaksi ganda &amp; stok tidak sesuai</span>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    return <>{children}</>;
}
