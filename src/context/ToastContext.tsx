"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import Toast, { type ToastType } from "@/src/components/ui/Toast";
import ConfirmDialog, { type OpsiKonfirmasi } from "@/src/components/ui/ConfirmDialog";

interface ToastItem {
    id: string;
    message: string;
    type: ToastType;
}

interface ToastContextValue {
    showToast: (message: string, type?: ToastType) => void;
    // pengganti window.confirm: await konfirmasi({ pesan }) → true kalau user memilih Ya
    konfirmasi: (opsi: OpsiKonfirmasi) => Promise<boolean>;
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

// hanya 1 toast tampil: pesan yang sama tidak muncul lagi selama masih tampil,
// pesan berbeda menggantikan yang sedang tampil (tidak menumpuk)
function tambahSatu(prev: ToastItem[], baru: ToastItem): ToastItem[] {
    if (prev.some((t) => t.message === baru.message && t.type === baru.type)) return prev;
    return [baru];
}

function generateId(): string {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
        return crypto.randomUUID();
    }
    // fallback untuk non-secure context (http di jaringan lokal, dsb)
    return `${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
}

export function ToastProvider({ children }: { children: ReactNode }) {
    const [toasts, setToasts] = useState<ToastItem[]>([]);

    const removeToast = useCallback((id: string) => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
    }, []);

    const showToast = useCallback((message: string, type: ToastType = "info") => {
        const id = generateId();
        setToasts((prev) => tambahSatu(prev, { id, message, type }));
    }, []);

    // Gelembung validasi bawaan browser ("Harap isi bidang ini") diganti toast + garis merah pada kolom.
    // Berlaku untuk semua form tanpa mengubah form satu per satu.
    useEffect(() => {
        let sudahTampil = false;
        const tidakValid = (e: Event) => {
            const kolom = e.target as HTMLInputElement;
            if (!(kolom instanceof HTMLElement) || !("validity" in kolom)) return;
            e.preventDefault();
            kolom.setAttribute("aria-invalid", "true");
            // satu submit bisa memicu beberapa kolom: cukup 1 pesan & fokus ke kolom pertama
            if (sudahTampil) return;
            sudahTampil = true;
            setTimeout(() => { sudahTampil = false; }, 0);
            kolom.focus();

            const label = (kolom.labels?.[0]?.textContent
                ?? kolom.closest("div")?.querySelector("label")?.textContent
                ?? kolom.getAttribute("placeholder")
                ?? "Kolom ini").replace(/\s*\*\s*$/, "").trim();
            const v = kolom.validity;
            const pesan = v.valueMissing ? `${label} wajib diisi.`
                : v.rangeUnderflow ? `${label} minimal ${kolom.getAttribute("min")}.`
                : v.rangeOverflow ? `${label} maksimal ${kolom.getAttribute("max")}.`
                : v.typeMismatch || v.patternMismatch || v.badInput ? `Format ${label} tidak sesuai.`
                : v.tooShort ? `${label} minimal ${kolom.getAttribute("minlength")} karakter.`
                : v.stepMismatch ? `Nilai ${label} tidak sesuai.`
                : `Periksa kembali ${label}.`;
            const id = generateId();
            setToasts((prev) => tambahSatu(prev, { id, message: pesan, type: "warning" }));
        };
        // garis merah hilang begitu kolom diperbaiki
        const diubah = (e: Event) => {
            const kolom = e.target as HTMLInputElement;
            if (kolom?.getAttribute?.("aria-invalid") === "true" && kolom.checkValidity?.()) kolom.removeAttribute("aria-invalid");
        };
        document.addEventListener("invalid", tidakValid, true);
        document.addEventListener("input", diubah, true);
        document.addEventListener("change", diubah, true);
        return () => {
            document.removeEventListener("invalid", tidakValid, true);
            document.removeEventListener("input", diubah, true);
            document.removeEventListener("change", diubah, true);
        };
    }, []);

    const [dialog, setDialog] = useState<OpsiKonfirmasi | null>(null);
    const jawabRef = useRef<((ya: boolean) => void) | null>(null);

    const konfirmasi = useCallback((opsi: OpsiKonfirmasi) => {
        jawabRef.current?.(false); // dialog lama (kalau ada) dianggap batal
        setDialog(opsi);
        return new Promise<boolean>((resolve) => {
            jawabRef.current = resolve;
        });
    }, []);

    const jawab = useCallback((ya: boolean) => {
        jawabRef.current?.(ya);
        jawabRef.current = null;
        setDialog(null);
    }, []);

    return (
        <ToastContext.Provider value={{ showToast, konfirmasi }}>
            {children}
            {dialog && <ConfirmDialog {...dialog} onJawab={jawab} />}
            {/* HP: di atas tab bar bawah (TabBarMobile ±65px, hanya < sm) agar tidak menutupinya */}
            <div className="fixed bottom-[81px] left-4 right-4 sm:bottom-4 sm:left-auto sm:right-4 z-[9999] flex flex-col gap-2 items-stretch sm:items-end pointer-events-none">
                {toasts.map((toast) => (
                    <Toast
                        key={toast.id}
                        message={toast.message}
                        type={toast.type}
                        onClose={() => removeToast(toast.id)}
                    />
                ))}
            </div>
        </ToastContext.Provider>
    );
}

export function useToast() {
    const context = useContext(ToastContext);
    if (!context) {
        throw new Error("useToast harus dipakai di dalam <ToastProvider>");
    }
    return context;
}