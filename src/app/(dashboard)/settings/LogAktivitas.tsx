'use client';

import DataTable, { TableColumn } from "@/src/components/ui/DataTable";
import { LogAktivitas as DataLog } from "@/src/types/pengaturan";
import { useRouter } from "next/navigation";
import { useState } from "react";

type BarisLog = DataLog & Record<string, unknown>;

interface LogAktivitasProps {
    dataLog: DataLog[];
    tglDari: string;
    tglSampai: string;
    gagal: boolean;
}

const formatWaktu = (waktu: string) =>
    new Date(waktu.replace(" ", "T") + "+07:00").toLocaleString("id-ID", {
        day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit", timeZone: "Asia/Jakarta",
    });

const warnaAksi = (aksi: string) =>
    /^Hapus|^Batal/.test(aksi) ? "bg-error/10 text-error"
        : /^Ubah|^Ganti/.test(aksi) ? "bg-primary/10 text-primary"
            : "bg-base-200 text-base-content/70";

export default function LogAktivitas({ dataLog, tglDari, tglSampai, gagal }: LogAktivitasProps) {
    const router = useRouter();
    const [inputDari, setInputDari] = useState(tglDari);
    const [inputSampai, setInputSampai] = useState(tglSampai);

    const terapkanPeriode = (dari: string, sampai: string) => {
        if (!dari || !sampai) return;
        router.push(`/settings?tab=log&dari=${dari}&sampai=${sampai}`);
    };

    const columns: TableColumn<BarisLog>[] = [
        {
            header: "WAKTU",
            sortKey: "waktu",
            className: "whitespace-nowrap",
            renderCell: (l) => formatWaktu(l.waktu),
        },
        {
            header: "PENGGUNA",
            sortKey: "pengguna",
            renderCell: (l) => (
                <div className="min-w-[120px]">
                    <p className="font-medium">{l.pengguna || "-"}</p>
                    {l.role && <p className="text-[11px] text-base-content/50">{l.role}</p>}
                </div>
            ),
        },
        {
            header: "MODUL",
            sortKey: "modul",
            className: "whitespace-nowrap",
            renderCell: (l) => l.modul,
        },
        {
            header: "AKSI",
            sortKey: "aksi",
            renderCell: (l) => (
                <span className={`inline-block whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${warnaAksi(l.aksi)}`}>{l.aksi}</span>
            ),
        },
        {
            header: "NO. / KODE",
            sortKey: "referensi",
            className: "whitespace-nowrap",
            renderCell: (l) => l.referensi || "-",
        },
        {
            header: "KETERANGAN",
            renderCell: (l) => <span className="block min-w-[260px] text-base-content/70">{l.keterangan || "-"}</span>,
        },
    ];

    return (
        <div className="flex flex-col gap-3">
            {gagal && (
                <p className="rounded-2xl border border-error/20 bg-error/5 p-4 text-sm text-error">
                    Log aktivitas belum bisa dimuat. Pastikan backend terbaru sudah dipasang, lalu muat ulang halaman.
                </p>
            )}
            <DataTable<BarisLog>
                dataAwal={dataLog as BarisLog[]}
                columns={columns}
                searchKeys={["pengguna", "modul", "aksi", "referensi", "keterangan"]}
                filenameExport="Log_Aktivitas"
                stickyHalaman
                toolbarExtra={
                    <div className="flex flex-wrap items-center gap-2 text-xs max-sm:w-full">
                        <span className="max-sm:w-full">Periode</span>
                        <input
                            type="date"
                            className="input input-sm bg-base-200 border-0 sm:flex-1 md:min-w-[130px]"
                            value={inputDari}
                            max={inputSampai || undefined}
                            onChange={(e) => {
                                setInputDari(e.target.value);
                                terapkanPeriode(e.target.value, inputSampai);
                            }}
                        />
                        <span>s/d</span>
                        <input
                            type="date"
                            className="input input-sm bg-base-200 border-0 sm:flex-1 md:min-w-[130px]"
                            value={inputSampai}
                            min={inputDari || undefined}
                            onChange={(e) => {
                                setInputSampai(e.target.value);
                                terapkanPeriode(inputDari, e.target.value);
                            }}
                        />
                    </div>
                }
                excelMapping={(l, idx) => ({
                    No: idx + 1,
                    Waktu: l.waktu,
                    Pengguna: l.pengguna,
                    Role: l.role,
                    Modul: l.modul,
                    Aksi: l.aksi,
                    Referensi: l.referensi,
                    Keterangan: l.keterangan,
                })}
                pdfMapping={(l, idx) => [idx + 1, l.waktu, l.pengguna ?? "-", l.modul, l.aksi, l.referensi ?? "-", l.keterangan ?? "-"]}
            />
        </div>
    );
}
