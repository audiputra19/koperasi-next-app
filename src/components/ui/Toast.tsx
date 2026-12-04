"use client";

import { cn } from "@/src/lib/cn";
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

export type ToastType = "success" | "error" | "warning" | "info";

interface ToastProps {
    message: string;
    type: ToastType;
    onClose: () => void;
    duration?: number;
}

// kartu putih + ikon berwarna lembut (warna status hanya di ikon & garis waktu)
const config: Record<ToastType, { icon: React.ReactNode; judul: string; ikon: string; garis: string }> = {
    success: {
        icon: <CheckCircle2 size={18} />,
        judul: "Berhasil",
        ikon: "bg-success/10 text-success",
        garis: "bg-success",
    },
    error: {
        icon: <XCircle size={18} />,
        judul: "Gagal",
        ikon: "bg-error/10 text-error",
        garis: "bg-error",
    },
    warning: {
        icon: <AlertTriangle size={18} />,
        judul: "Perhatian",
        ikon: "bg-warning/15 text-warning",
        garis: "bg-warning",
    },
    info: {
        icon: <Info size={18} />,
        judul: "Informasi",
        ikon: "bg-primary/10 text-primary",
        garis: "bg-primary",
    },
};

// lama animasi keluar (sama dengan duration-200 di className)
const ANIMASI_KELUAR_MS = 200;

export default function Toast({ message, type, onClose, duration = 4000 }: ToastProps) {
    const [isLeaving, setIsLeaving] = useState(false);

    const handleClose = useCallback(() => {
        setIsLeaving(true);
        setTimeout(onClose, ANIMASI_KELUAR_MS);
    }, [onClose]);

    useEffect(() => {
        const dismissTimer = setTimeout(() => handleClose(), duration);
        return () => clearTimeout(dismissTimer);
    }, [duration, handleClose]);

    const { icon, judul, ikon, garis } = config[type];

    return (
        <div
            role={type === "error" ? "alert" : "status"}
            className={cn(
                "pointer-events-auto relative w-full overflow-hidden rounded-xl border border-base-300 bg-base-100 shadow-lg sm:w-[360px]",
                // masuk/keluar: hanya opacity + geser (ringan). HP dari bawah, layar besar dari kanan
                "transition-[opacity,translate] duration-200 ease-out",
                "starting:opacity-0 starting:translate-y-2 sm:starting:translate-y-0 sm:starting:translate-x-4",
                isLeaving && "opacity-0 translate-y-2 sm:translate-y-0 sm:translate-x-4"
            )}
        >
            <div className="flex items-start gap-3 p-3.5 pr-10">
                <span className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-lg", ikon)}>
                    {icon}
                </span>
                <div className="min-w-0 pt-0.5">
                    <p className="text-sm font-semibold leading-tight">{judul}</p>
                    <p className="mt-0.5 break-words text-[13px] leading-snug text-base-content/70">{message}</p>
                </div>
            </div>
            <button
                type="button"
                onClick={handleClose}
                aria-label="Tutup"
                className="absolute right-2 top-2 rounded-md p-1 text-base-content/40 transition-colors hover:bg-base-200 hover:text-base-content cursor-pointer"
            >
                <X size={15} />
            </button>
            {/* garis sisa waktu tampil (CSS saja) */}
            <span
                className={cn("absolute bottom-0 left-0 h-0.5 w-full origin-left opacity-60", garis)}
                style={{ animation: `toast-waktu ${duration}ms linear forwards` }}
            />
        </div>
    );
}
