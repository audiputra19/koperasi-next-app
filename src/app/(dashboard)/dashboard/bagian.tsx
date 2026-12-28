import { cn } from "@/src/lib/cn";
import { ArrowRight, ChevronRight, TrendingDown, TrendingUp } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

// bagian tampilan yang dipakai bersama DashboardView, SeksiKoperasi & Grafik
export const TZ = "Asia/Jakarta";
export const NAMA_BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];

export const rupiah = (n: number) => `Rp ${Math.round(n).toLocaleString("id-ID")}`;

// angka ringkas untuk grafik: 1,2 jt / 850 rb
export const ringkas = (n: number) => {
    if (n >= 1_000_000) return `${(n / 1_000_000).toLocaleString("id-ID", { maximumFractionDigits: 1 })} jt`;
    if (n >= 1_000) return `${(n / 1_000).toLocaleString("id-ID", { maximumFractionDigits: n < 10_000 ? 1 : 0 })} rb`;
    return Math.round(n).toLocaleString("id-ID");
};

// min-w-0: kartu tidak ikut melebar mengikuti isi (HP tidak scroll ke samping)
export const kartu = "min-w-0 rounded-2xl border border-base-300 bg-base-100 shadow-sm";

export const kotakIkon = (ikon: ReactNode) => (
    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">{ikon}</span>
);

export const judulKartu = (ikon: ReactNode, teks: string, kanan?: ReactNode) => (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-x-2 gap-y-2">
        <div className="flex min-w-0 items-center gap-3">
            {kotakIkon(ikon)}
            <h2 className="text-[15px] font-semibold leading-tight">{teks}</h2>
        </div>
        {kanan}
    </div>
);

export const kosong = (teks: string) => <div className="py-8 text-center text-sm text-base-content/60">{teks}</div>;

export const lihat = (path: string | undefined, teks = "Lihat") => path && (
    <Link href={path} className="flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-base-content/5 px-3 py-1.5 text-xs font-semibold hover:bg-primary/10 hover:text-primary">
        {teks} <ArrowRight size={14} />
    </Link>
);

// naik/turun dibanding periode sebelumnya
export function Tren({ persen, ket }: { persen: number | null; ket: string }) {
    if (persen === null) return null;
    const naik = persen >= 0;
    return (
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-base-content/60">
            <span className={cn("flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold", naik ? "bg-primary/10 text-primary" : "bg-error/10 text-error")}>
                {naik ? "+" : ""}{persen.toLocaleString("id-ID", { maximumFractionDigits: 1 })}%
                {naik ? <TrendingUp size={13} /> : <TrendingDown size={13} />}
            </span>
            <span>{ket}</span>
        </div>
    );
}

// kartu angka di samping kartu utama
export function KartuAngka({ judul, nilai, ket, icon, path }: { judul: string; nilai: string; ket: ReactNode; icon: ReactNode; path?: string }) {
    return (
        <div className={cn(kartu, "flex flex-col justify-between p-5 xl:col-span-4")}>
            {judulKartu(icon, judul, path && (
                <Link href={path} aria-label={`Buka ${judul}`} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-base-content/5 hover:bg-primary/10 hover:text-primary">
                    <ArrowRight size={16} />
                </Link>
            ))}
            <div>
                <div className="break-words text-xl font-bold leading-tight tracking-tight">{nilai}</div>
                <div className="mt-1 text-xs text-base-content/60">{ket}</div>
            </div>
        </div>
    );
}

export function BarisTindakan({ judul, nilai, ket, icon, path, aktif }: { judul: string; nilai: string; ket: string; icon: ReactNode; path: string; aktif: boolean }) {
    return (
        <Link href={path} className="group flex min-w-0 items-center gap-3 rounded-2xl bg-base-content/[.03] px-3 py-2.5 hover:bg-primary/10">
            <span className={cn("shrink-0", aktif ? "text-primary" : "text-base-content/40")}>{icon}</span>
            <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold leading-tight">{judul}</span>
                <span className="block text-xs text-base-content/60">{ket}</span>
            </span>
            <span className={cn(
                "shrink-0 whitespace-nowrap rounded-full px-2.5 py-0.5 text-sm font-bold",
                aktif ? "bg-primary text-primary-content" : "bg-base-content/5 text-base-content/50"
            )}>
                {nilai}
            </span>
            <ChevronRight size={16} className="shrink-0 text-base-content/30" />
        </Link>
    );
}

export interface PotonganDonat {
    nama: string;
    nilai: number;
    teks: string;
    ket?: string;
    path?: string;
    merah?: boolean; // khusus peringatan (stok habis)
}

// tingkat biru per urutan potongan
const KEPEKATAN = [1, 0.5, 0.22];

// diagram donat + keterangan nilai di sampingnya
export function Donat({ data, tengah, ketTengah }: { data: PotonganDonat[]; tengah: string; ketTengah: string }) {
    const total = data.reduce((s, d) => s + d.nilai, 0);
    const R = 42;
    const keliling = 2 * Math.PI * R;
    const jumlahIsi = data.filter((d) => d.nilai > 0).length;
    const celah = jumlahIsi > 1 ? 2 : 0;
    const awal = data.map((_, i) => data.slice(0, i).reduce((s, d) => s + d.nilai, 0));
    const warna = (d: PotonganDonat) => (d.merah ? "text-error" : "text-primary");
    const pekat = (d: PotonganDonat, i: number) => (d.merah ? 1 : KEPEKATAN[i % KEPEKATAN.length]);

    return (
        <div className="flex flex-1 flex-col items-center justify-center gap-5 sm:flex-row sm:gap-6 xl:flex-col xl:gap-5 2xl:flex-row 2xl:gap-6">
            <div className="relative h-40 w-40 shrink-0">
                <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90" aria-hidden="true">
                    <circle cx="50" cy="50" r={R} fill="none" strokeWidth="13" className="stroke-base-content/5" />
                    {total > 0 && data.map((d, i) => d.nilai > 0 && (
                        <circle
                            key={d.nama} cx="50" cy="50" r={R} fill="none" stroke="currentColor" strokeWidth="13"
                            className={warna(d)} strokeOpacity={pekat(d, i)}
                            strokeDasharray={`${Math.max(0.8, (d.nilai / total) * keliling - celah)} ${keliling}`}
                            strokeDashoffset={-(awal[i] / total) * keliling}
                        >
                            <title>{`${d.nama}: ${d.teks}`}</title>
                        </circle>
                    ))}
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span className="text-xl font-bold leading-tight tracking-tight">{tengah}</span>
                    <span className="text-xs text-base-content/60">{ketTengah}</span>
                </div>
            </div>
            <div className="flex w-full min-w-0 flex-1 flex-col gap-3 sm:w-auto xl:w-full xl:flex-none 2xl:w-auto 2xl:flex-1">
                {data.map((d, i) => {
                    const isi = (
                        <>
                            <svg viewBox="0 0 10 10" className={cn("mt-1 h-2.5 w-2.5 shrink-0", warna(d))} aria-hidden="true">
                                <rect width="10" height="10" rx="3" fill="currentColor" fillOpacity={pekat(d, i)} />
                            </svg>
                            <span className="min-w-0 flex-1">
                                <span className="flex flex-wrap items-baseline justify-between gap-x-2 text-sm">
                                    <span className="text-base-content/70">{d.nama}</span>
                                    <b className="whitespace-nowrap font-semibold">{d.teks}</b>
                                </span>
                                <span className="block text-xs text-base-content/60">
                                    {total > 0 ? ((d.nilai / total) * 100).toLocaleString("id-ID", { maximumFractionDigits: 1 }) : 0}%{d.ket && ` · ${d.ket}`}
                                </span>
                            </span>
                        </>
                    );
                    return d.path
                        ? <Link key={d.nama} href={d.path} className="flex min-w-0 gap-2.5 hover:text-primary">{isi}</Link>
                        : <div key={d.nama} className="flex min-w-0 gap-2.5">{isi}</div>;
                })}
            </div>
        </div>
    );
}

// grafik batang mendatar, terbesar = penuh
export function BatangDatar({ data }: { data: { nama: string; nilai: number; teks: string }[] }) {
    const maks = Math.max(1, ...data.map((d) => d.nilai));
    return (
        <div className="flex flex-1 flex-col justify-around gap-3">
            {data.map((d, i) => (
                <div key={`${i}-${d.nama}`}>
                    <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
                        <span className="min-w-0 truncate text-base-content/70" title={d.nama}>{d.nama}</span>
                        <b className="shrink-0 font-semibold">{d.teks}</b>
                    </div>
                    <div className="h-2.5 rounded-full bg-base-content/5">
                        <div className="h-full min-w-1 rounded-full bg-linear-to-r from-primary to-blue-400" style={{ width: `${(d.nilai / maks) * 100}%` }} />
                    </div>
                </div>
            ))}
        </div>
    );
}

export const Kerangka = ({ className }: { className?: string }) => <div className={cn(kartu, "skeleton", className)} />;
