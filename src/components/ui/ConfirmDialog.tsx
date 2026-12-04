"use client";

import { cn } from "@/src/lib/cn";
import { AlertTriangle, HelpCircle } from "lucide-react";
import { useEffect, useRef } from "react";

export interface OpsiKonfirmasi {
    judul?: string;
    pesan: string;
    teksYa?: string;
    teksBatal?: string;
    // aksi yang tidak bisa dibatalkan (hapus, batalkan): ikon peringatan merah lembut
    bahaya?: boolean;
}

interface ConfirmDialogProps extends OpsiKonfirmasi {
    onJawab: (ya: boolean) => void;
}

// pengganti window.confirm bawaan browser, bergaya aplikasi
export default function ConfirmDialog({ judul, pesan, teksYa = "Ya, lanjutkan", teksBatal = "Batal", bahaya = false, onJawab }: ConfirmDialogProps) {
    const tombolYaRef = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        tombolYaRef.current?.focus();
        const tekanEsc = (e: KeyboardEvent) => {
            if (e.key === "Escape") onJawab(false);
        };
        document.addEventListener("keydown", tekanEsc);
        return () => document.removeEventListener("keydown", tekanEsc);
    }, [onJawab]);

    return (
        <div
            onClick={() => onJawab(false)}
            className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/50 p-4 transition-opacity duration-150 starting:opacity-0"
        >
            <div
                onClick={(e) => e.stopPropagation()}
                role="alertdialog"
                aria-modal="true"
                aria-label={judul ?? "Konfirmasi"}
                className="w-full max-w-[380px] overflow-hidden rounded-2xl border border-base-300 bg-base-100 shadow-2xl transition-[opacity,scale] duration-150 ease-out starting:scale-95 starting:opacity-0"
            >
                <div className="h-1 bg-linear-to-r from-primary to-blue-400" />
                <div className="flex gap-3.5 p-5">
                    <span className={cn(
                        "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
                        bahaya ? "bg-error/10 text-error" : "bg-primary/10 text-primary"
                    )}>
                        {bahaya ? <AlertTriangle size={20} /> : <HelpCircle size={20} />}
                    </span>
                    <div className="min-w-0 pt-0.5">
                        <h3 className="font-semibold leading-tight">{judul ?? "Konfirmasi"}</h3>
                        <p className="mt-1 break-words text-sm leading-relaxed text-base-content/70">{pesan}</p>
                    </div>
                </div>
                <div className="flex justify-end gap-2 border-t border-base-300 bg-base-200/50 px-5 py-3">
                    <button
                        type="button"
                        onClick={() => onJawab(false)}
                        className="h-9 rounded-lg px-4 text-sm font-medium text-base-content/80 transition-colors hover:bg-base-300 cursor-pointer"
                    >
                        {teksBatal}
                    </button>
                    <button
                        ref={tombolYaRef}
                        type="button"
                        onClick={() => onJawab(true)}
                        className="h-9 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-content shadow-sm shadow-primary/25 transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary cursor-pointer"
                    >
                        {teksYa}
                    </button>
                </div>
            </div>
        </div>
    );
}
