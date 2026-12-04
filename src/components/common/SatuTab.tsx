'use client';

import { ReactNode, useEffect, useState } from "react";

interface SatuTabProps {
    children: ReactNode;
}

const NAMA_KUNCI = "kopsa-satu-tab";

// Aplikasi hanya boleh terbuka di 1 tab / jendela (tab Chrome & aplikasi yang di-install saling mengenali).
// Pakai Web Locks API: kunci otomatis lepas saat tab ditutup, lalu tab yang menunggu langsung aktif.
export default function SatuTab({ children }: SatuTabProps) {
    const [status, setStatus] = useState<"cek" | "aktif" | "diblokir">("cek");

    useEffect(() => {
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

        navigator.locks.request(NAMA_KUNCI, { ifAvailable: true }, (kunci) => {
            if (kunci) return tahanKunci();
            if (selesai) return;
            setStatus("diblokir");
            // tunggu sampai tab lain ditutup, lalu tab ini aktif
            navigator.locks.request(NAMA_KUNCI, tahanKunci);
        });

        return () => {
            selesai = true;
            lepasKunci?.();
        };
    }, []);

    if (status === "cek") return null;

    if (status === "diblokir") {
        return (
            <div className="flex min-h-screen items-center justify-center bg-base-200 p-6">
                <div className="max-w-md rounded-box border border-base-300 bg-base-100 p-6 text-center shadow">
                    <h1 className="text-lg font-semibold">Aplikasi sudah terbuka</h1>
                    <p className="mt-2 text-sm text-base-content/70">
                        Aplikasi Koperasi sudah terbuka di tab atau jendela lain. Gunakan yang sudah terbuka,
                        lalu tutup tab ini.
                    </p>
                    <p className="mt-2 text-xs text-base-content/50">
                        Halaman ini otomatis aktif kalau tab/jendela lain sudah ditutup.
                    </p>
                </div>
            </div>
        );
    }

    return <>{children}</>;
}
