'use client';

import { NAMA_JENIS_SIMPANAN } from "@/src/components/simpanan/DaftarSimpananTable";
import { SimpananService } from "@/src/features/simpanan/simpanan.service";
import { cn } from "@/src/lib/cn";
import { SaldoSimpanan, Simpanan } from "@/src/types/simpanan";
import moment from "moment-timezone";
import { useEffect, useState } from "react";

interface RiwayatAnggotaProps {
    saldo: SaldoSimpanan;
}

const rupiah = (n: number) => `Rp ${Math.round(n).toLocaleString("id-ID")}`;

// saldo & semua riwayat simpanan 1 anggota (diambil saat popup dibuka)
export default function RiwayatAnggota({ saldo }: RiwayatAnggotaProps) {
    const [data, setData] = useState<Simpanan[] | null>(null);
    const [gagal, setGagal] = useState(false);

    useEffect(() => {
        let aktif = true;
        SimpananService.getDaftarSimpanan({ kdPelanggan: saldo.kdPelanggan })
            .then((hasil) => aktif && setData(hasil))
            .catch(() => aktif && setGagal(true));
        return () => { aktif = false; };
    }, [saldo.kdPelanggan]);

    return (
        <div className="flex flex-col gap-4 text-sm">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {[
                    { judul: "Pokok", nilai: saldo.pokok },
                    { judul: "Wajib", nilai: saldo.wajib },
                    { judul: "Sukarela", nilai: saldo.sukarela },
                    { judul: "Total", nilai: saldo.total, utama: true },
                ].map((k) => (
                    <div key={k.judul} className={cn("min-w-0 rounded-xl px-3 py-2.5", k.utama ? "bg-primary/10" : "bg-base-200/60")}>
                        <p className="text-xs text-base-content/60">{k.judul}</p>
                        <p className={cn("truncate font-bold", k.utama && "text-primary")}>{rupiah(k.nilai)}</p>
                    </div>
                ))}
            </div>

            {gagal ? (
                <p className="py-8 text-center text-base-content/50">Riwayat gagal dimuat.</p>
            ) : !data ? (
                <div className="flex justify-center py-8"><span className="loading loading-spinner text-primary" /></div>
            ) : data.length === 0 ? (
                <p className="py-8 text-center text-base-content/50">Belum ada riwayat simpanan.</p>
            ) : (
                <div className="flex flex-col divide-y divide-base-200">
                    {data.map((s) => (
                        <div key={s.idSimpanan} className="flex items-center justify-between gap-3 py-2.5">
                            <div className="min-w-0">
                                <p className="font-medium">
                                    {s.tipe === "tarik" ? "Tarik" : "Setor"} {NAMA_JENIS_SIMPANAN[s.jenis] ?? s.jenis}
                                    {moment(s.tanggal).isAfter(moment().tz("Asia/Jakarta").endOf("day")) && (
                                        <span className="ml-1.5 whitespace-nowrap rounded-full bg-base-200 px-1.5 py-0.5 text-[10px] font-semibold text-base-content/60">Belum masuk</span>
                                    )}
                                </p>
                                <p className="break-words text-xs text-base-content/60">
                                    <span className="whitespace-nowrap">{moment(s.tanggal).tz("Asia/Jakarta").format("DD/MM/YYYY")}</span>
                                    {" · "}{s.noSimpanan}{s.keterangan ? ` · ${s.keterangan}` : ""}
                                </p>
                            </div>
                            <span className={cn("shrink-0 whitespace-nowrap font-bold", s.tipe === "tarik" && "text-error")}>
                                {s.tipe === "tarik" ? "-" : "+"}{rupiah(s.jumlah)}
                            </span>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
