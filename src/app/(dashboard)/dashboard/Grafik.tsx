'use client';

import { cn } from "@/src/lib/cn";
import { ReactNode, useState } from "react";
import { judulKartu, kartu, ringkas, rupiah } from "./bagian";

export interface Batang {
    kunci: string;
    label: string; // di bawah batang
    judul: string; // di tooltip
    total: number;
    ket: string;
}

export interface PeriodeGrafik {
    id: string;
    nama: string;
    data: Batang[];
}

// batas atas sumbu yang bulat (1, 2, 2,5, 5, 10 × 10^n) dibagi 4 garis
const batasAtas = (maks: number) => {
    if (maks <= 0) return 400_000; // belum ada data
    const kasar = maks / 4;
    const pangkat = 10 ** Math.floor(Math.log10(kasar));
    return [1, 2, 2.5, 5, 10].map((x) => x * pangkat).find((x) => x >= kasar)! * 4;
};

// grafik batang: batang terakhir (hari/bulan ini) tersorot, arahkan kursor / ketuk batang lain untuk melihat nilainya
// banding: pilihan tambahan "Bandingkan" (bulan lalu vs bulan ini)
export default function GrafikBatang({ judul, icon, periode, banding, className }: { judul: string; icon: ReactNode; periode: PeriodeGrafik[]; banding?: DataBanding; className?: string }) {
    const [idPeriode, setIdPeriode] = useState(periode[0].id);
    const [dipilih, setDipilih] = useState<string | null>(null);

    const { data } = periode.find((p) => p.id === idPeriode) ?? periode[0];
    const atas = batasAtas(Math.max(...data.map((d) => d.total)));
    const indexAktif = Math.max(0, dipilih ? data.findIndex((d) => d.kunci === dipilih) : data.length - 1);
    const aktif = data[indexAktif];
    const posisi = ((indexAktif + 0.5) / data.length) * 100;
    const rapat = data.length > 12;
    const pilihan = [...periode.map(({ id, nama }) => ({ id, nama })), ...(banding ? [{ id: "banding", nama: "Bandingkan" }] : [])];

    return (
        <div className={cn(kartu, "flex flex-col p-5", className)}>
            {judulKartu(icon, judul, pilihan.length > 1 && (
                <div className="flex shrink-0 rounded-full bg-base-content/5 p-1">
                    {pilihan.map((p) => (
                        <button
                            key={p.id}
                            type="button"
                            aria-pressed={p.id === idPeriode}
                            onClick={() => { setIdPeriode(p.id); setDipilih(null); }}
                            className={cn(
                                "cursor-pointer whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold",
                                p.id === idPeriode ? "bg-primary text-primary-content" : "text-base-content/60 hover:text-base-content"
                            )}
                        >
                            {p.nama}
                        </button>
                    ))}
                </div>
            ))}
            {banding && idPeriode === "banding" ? <IsiBanding {...banding} /> : <>
            <p className="-mt-2 mb-1 text-sm text-base-content/60">
                Total <b className="text-base-content">{rupiah(data.reduce((s, d) => s + d.total, 0))}</b>
            </p>

            <div className="flex min-h-[230px] flex-1 gap-2" onMouseLeave={() => setDipilih(null)}>
                {/* angka sumbu; pt-14 = ruang tooltip di atas batang tertinggi */}
                <div className="flex w-11 shrink-0 flex-col justify-between pb-6 pt-14 text-right text-[11px] leading-none text-base-content/50">
                    {[4, 3, 2, 1, 0].map((i) => <span key={i} className="-my-[5px] whitespace-nowrap">{ringkas((atas / 4) * i)}</span>)}
                </div>
                <div className="flex min-w-0 flex-1 flex-col">
                    <div className="relative flex-1 pt-14">
                        <div className="relative h-full">
                            <div className="absolute inset-0 flex flex-col justify-between">
                                {[4, 3, 2, 1, 0].map((i) => <div key={i} className="h-0 border-t border-dashed border-base-300" />)}
                            </div>
                            <div className="absolute inset-0 flex">
                                {data.map((d, i) => (
                                    <div
                                        key={d.kunci}
                                        role="img"
                                        aria-label={`${d.judul}: ${rupiah(d.total)}, ${d.ket}`}
                                        onMouseEnter={() => setDipilih(d.kunci)}
                                        onClick={() => setDipilih(d.kunci)}
                                        className={cn("flex min-w-0 flex-1 cursor-pointer items-end justify-center", rapat ? "px-px sm:px-0.5" : "px-1 sm:px-1.5")}
                                    >
                                        <div
                                            className={cn(
                                                "w-full max-w-14 bg-linear-to-b from-primary to-blue-400",
                                                rapat ? "rounded-t-[4px]" : "rounded-t-xl",
                                                i !== indexAktif && "opacity-25"
                                            )}
                                            style={{ height: d.total > 0 ? `max(4px, ${(d.total / atas) * 100}%)` : 0 }}
                                        />
                                    </div>
                                ))}
                            </div>
                            {/* tooltip selalu di ruang atas (tidak menutupi batang lain), garis putus-putus ke batangnya */}
                            <div
                                className="pointer-events-none absolute -top-3 border-l border-dashed border-primary/60"
                                style={{ left: `${posisi}%`, bottom: `${(aktif.total / atas) * 100}%` }}
                            />
                            {/* digeser sebanding posisinya, jadi tidak pernah keluar kartu */}
                            <div
                                className="pointer-events-none absolute -top-14 z-10 whitespace-nowrap rounded-xl border border-base-300 bg-base-100 px-3 py-1.5 shadow-md"
                                style={{ left: `${posisi}%`, transform: `translateX(-${posisi}%)` }}
                            >
                                <div className="text-[11px] leading-tight text-base-content/60">{aktif.judul} · {aktif.ket}</div>
                                <div className="text-sm font-bold leading-tight">{rupiah(aktif.total)}</div>
                            </div>
                        </div>
                    </div>
                    <div className="flex h-6 items-end">
                        {data.map((d, i) => (
                            <div key={d.kunci} className="relative h-4 min-w-0 flex-1">
                                {/* 30 batang: label tiap 5 hari (HP 10 hari), dihitung dari hari ini */}
                                {(!rapat || (data.length - 1 - i) % 5 === 0) && (
                                    <span className={cn(
                                        "absolute bottom-0 whitespace-nowrap text-[11px] leading-none",
                                        rapat && (data.length - 1 - i) % 10 !== 0 && "max-sm:hidden",
                                        rapat && i === data.length - 1 ? "right-0" : "left-1/2 -translate-x-1/2",
                                        i === indexAktif ? "font-bold text-primary" : "text-base-content/60"
                                    )}>
                                        {d.label}
                                    </span>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            </div>
            </>}
        </div>
    );
}

export interface KelompokBanding {
    label: string; // rentang tanggal, mis. "1–7"
    lalu: number;
    ini: number | null; // null = minggunya belum berjalan
    berjalan: boolean; // minggu yang sedang berjalan
}

export interface DataBanding {
    data: KelompokBanding[];
    bulanLalu: { nama: string; ket: string; total: number };
    bulanIni: { nama: string; ket: string; total: number };
}

// dua batang per minggu: bulan lalu (muda) & bulan ini (biru)
function IsiBanding({ data, bulanLalu, bulanIni }: DataBanding) {
    const [dipilih, setDipilih] = useState<number | null>(null);
    const atas = batasAtas(Math.max(...data.flatMap((d) => [d.lalu, d.ini ?? 0])));
    const indexAktif = dipilih ?? Math.max(0, data.findIndex((d) => d.berjalan));
    const aktif = data[indexAktif];
    const posisi = ((indexAktif + 0.5) / data.length) * 100;
    const tinggi = (n: number) => (n > 0 ? `max(4px, ${(n / atas) * 100}%)` : 0);
    const isi = (n: number | null) => (n === null ? "belum berjalan" : rupiah(n));

    return (
        <>
            <div className="-mt-2 mb-1 flex flex-wrap gap-x-5 gap-y-1 text-sm text-base-content/60">
                {[{ ...bulanLalu, muda: true }, { ...bulanIni, muda: false }].map((b) => (
                    <span key={b.nama} className="flex items-center gap-2">
                        <span className={cn("h-2.5 w-2.5 shrink-0 rounded-[3px] bg-primary", b.muda && "opacity-25")} />
                        <span>{b.nama} <b className="whitespace-nowrap text-base-content">{rupiah(b.total)}</b> <span className="whitespace-nowrap text-xs">({b.ket})</span></span>
                    </span>
                ))}
            </div>

            <div className="flex min-h-[230px] flex-1 gap-2" onMouseLeave={() => setDipilih(null)}>
                {/* pt-[72px] = ruang tooltip di atas batang tertinggi */}
                <div className="flex w-11 shrink-0 flex-col justify-between pb-6 pt-[72px] text-right text-[11px] leading-none text-base-content/50">
                    {[4, 3, 2, 1, 0].map((i) => <span key={i} className="-my-[5px] whitespace-nowrap">{ringkas((atas / 4) * i)}</span>)}
                </div>
                <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex-1 pt-[72px]">
                        <div className="relative h-full">
                            <div className="absolute inset-0 flex flex-col justify-between">
                                {[4, 3, 2, 1, 0].map((i) => <div key={i} className="h-0 border-t border-dashed border-base-300" />)}
                            </div>
                            <div className="absolute inset-0 flex">
                                {data.map((d, i) => (
                                    <div
                                        key={d.label}
                                        role="img"
                                        aria-label={`Tanggal ${d.label}: ${bulanLalu.nama} ${isi(d.lalu)}, ${bulanIni.nama} ${isi(d.ini)}`}
                                        onMouseEnter={() => setDipilih(i)}
                                        onClick={() => setDipilih(i)}
                                        className={cn("flex min-w-0 flex-1 cursor-pointer items-end justify-center gap-0.5 rounded-t-lg px-1 sm:gap-1 sm:px-2", i === indexAktif && "bg-base-content/[.04]")}
                                    >
                                        <div className="w-full max-w-12 rounded-t-lg bg-linear-to-b from-primary to-blue-400 opacity-25" style={{ height: tinggi(d.lalu) }} />
                                        <div className="w-full max-w-12 rounded-t-lg bg-linear-to-b from-primary to-blue-400" style={{ height: tinggi(d.ini ?? 0) }} />
                                    </div>
                                ))}
                            </div>
                            <div
                                className="pointer-events-none absolute -top-[72px] z-10 whitespace-nowrap rounded-xl border border-base-300 bg-base-100 px-3 py-1.5 text-[11px] leading-snug shadow-md"
                                style={{ left: `${posisi}%`, transform: `translateX(-${posisi}%)` }}
                            >
                                <div className="text-base-content/60">Tanggal {aktif.label}{aktif.berjalan && " · masih berjalan"}</div>
                                <div className="flex justify-between gap-4"><span className="text-base-content/60">{bulanLalu.nama}</span><b className="font-semibold">{isi(aktif.lalu)}</b></div>
                                <div className="flex justify-between gap-4"><span className="text-base-content/60">{bulanIni.nama}</span><b className="font-semibold text-primary">{isi(aktif.ini)}</b></div>
                            </div>
                        </div>
                    </div>
                    <div className="flex h-6 items-end">
                        {data.map((d, i) => (
                            <span key={d.label} className={cn("min-w-0 flex-1 whitespace-nowrap text-center text-[11px] leading-none", i === indexAktif ? "font-bold text-primary" : "text-base-content/60")}>
                                <span className="max-sm:hidden">Tgl </span>{d.label}
                            </span>
                        ))}
                    </div>
                </div>
            </div>
        </>
    );
}
