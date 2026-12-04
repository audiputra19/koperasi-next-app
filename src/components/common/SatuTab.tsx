'use client';

import { ReactNode, useEffect, useState } from "react";

interface SatuTabProps {
    children: ReactNode;
}

const NAMA_KUNCI = "kopsa-satu-tab";

// Aplikasi hanya boleh terbuka di 1 tab / jendela (tab Chrome & aplikasi yang di-install saling mengenali).
// Pakai Web Locks API: tab pertama memegang kunci (otomatis lepas saat tab ditutup), tab berikutnya hanya peringatan.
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
            // tab kedua diblokir total, hanya peringatan (tidak aktif sendiri walau tab pertama ditutup)
            if (!selesai) setStatus("diblokir");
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
                </div>
            </div>
        );
    }

    return <>{children}</>;
}
