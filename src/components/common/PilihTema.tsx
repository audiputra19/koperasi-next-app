'use client';

import { cn } from "@/src/lib/cn";
import { Monitor, Moon, Palette, Sun } from "lucide-react";
import { useState, useSyncExternalStore } from "react";

// tema tersimpan per perangkat (cookie kopsa-tema, dibaca root layout → <html data-theme> tanpa kedip).
// "system" = tanpa data-theme, daisyUI mengikuti prefers-color-scheme.
// Terang memakai data-theme="terang" (bukan "light"): tema light Kopsa meneruskan tema bawaan daisyUI yang selector
// [data-theme=light]-nya lebih kuat (warna ungu bawaan). "terang" bukan nama tema → memakai tema bawaan :root (light Kopsa)
// dan aturan gelap otomatis (:root:not([data-theme])) tidak berlaku.
export const ATRIBUT_TEMA: Record<"light" | "dark", string> = { light: "terang", dark: "dark" };
export type Tema = "light" | "dark" | "system";

const WARNA_BAR: Record<"light" | "dark", string> = { light: "#ffffff", dark: "#161619" };

const PILIHAN: { v: Tema; judul: string; icon: typeof Sun }[] = [
    { v: "light", judul: "Terang", icon: Sun },
    { v: "dark", judul: "Gelap", icon: Moon },
    { v: "system", judul: "Sistem", icon: Monitor },
];

const temaSekarang = (): Tema => {
    const t = document.documentElement.dataset.theme;
    return t === ATRIBUT_TEMA.light ? "light" : t === ATRIBUT_TEMA.dark ? "dark" : "system";
};

function terapkanTema(tema: Tema) {
    const html = document.documentElement;
    if (tema === "system") html.removeAttribute("data-theme");
    else html.dataset.theme = ATRIBUT_TEMA[tema];
    // disimpan 1 tahun
    document.cookie = `kopsa-tema=${tema}; path=/; max-age=31536000; samesite=lax`;
    // warna bar notifikasi HP ikut tema
    document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]').forEach((meta) => {
        const media = meta.getAttribute("media") ?? "";
        const gelap = tema === "dark" || (tema === "system" && media.includes("dark"));
        meta.content = WARNA_BAR[gelap ? "dark" : "light"];
    });
}

// tanpaBayangan: dipakai di halaman Akun anggota (kartu lain di sana tanpa shadow)
export default function PilihTema({ tanpaBayangan = false }: { tanpaBayangan?: boolean }) {
    const awal = useSyncExternalStore(() => () => {}, temaSekarang, () => "system" as Tema);
    const [dipilih, setDipilih] = useState<Tema | null>(null);
    const aktif = dipilih ?? awal;

    return (
        <div className={cn("overflow-hidden rounded-2xl border border-base-300 bg-base-100", !tanpaBayangan && "shadow-sm")}>
            <div className="flex items-center gap-3 border-b border-base-200 px-5 py-4">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Palette size={18} />
                </span>
                <div className="min-w-0">
                    <h2 className="font-bold">Tampilan</h2>
                    <p className="text-xs text-base-content/60">Tema terang, gelap, atau mengikuti pengaturan perangkat.</p>
                </div>
            </div>
            <div role="radiogroup" aria-label="Tema" className="grid grid-cols-3 gap-2 p-4 sm:p-5">
                {PILIHAN.map(({ v, judul, icon: Icon }) => {
                    const terpilih = aktif === v;
                    return (
                        <button
                            key={v}
                            type="button"
                            role="radio"
                            aria-checked={terpilih}
                            onClick={() => {
                                terapkanTema(v);
                                setDipilih(v);
                            }}
                            className={cn(
                                "flex min-w-0 flex-col items-center justify-center gap-1.5 rounded-xl border px-2 py-3 text-sm font-semibold transition-colors cursor-pointer",
                                terpilih ? "border-primary/40 bg-primary/5 text-primary" : "border-base-300 text-base-content/60 hover:bg-base-200/60"
                            )}
                        >
                            <Icon size={20} />
                            <span className="truncate">{judul}</span>
                        </button>
                    );
                })}
            </div>
        </div>
    );
}
