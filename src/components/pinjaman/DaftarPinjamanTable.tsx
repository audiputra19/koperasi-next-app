'use client';

import DataTable, { TableColumn } from "@/src/components/ui/DataTable";
import { formatPersen, progresPinjaman, statusTampil } from "@/src/features/pinjaman/simulasi";
import { cn } from "@/src/lib/cn";
import { Pinjaman } from "@/src/types/pinjaman";
import { ClipboardCheck, Eye } from "lucide-react";
import moment from "moment-timezone";
import { useMemo, useState } from "react";

type TablePinjaman = Pinjaman & Record<string, unknown>;

export const labelStatusPinjaman: Record<string, string> = {
    menunggu: "Menunggu",
    disetujui: "Disetujui",
    ditolak: "Ditolak",
    batal: "Dibatalkan",
    lunas: "Lunas",
};

export const warnaStatusPinjaman: Record<string, string> = {
    menunggu: "badge-soft badge-warning",
    disetujui: "badge-soft badge-success",
    ditolak: "badge-soft badge-error",
    batal: "badge-soft",
    lunas: "badge-soft badge-primary",
};

interface DaftarPinjamanTableProps {
    dataAwal: Pinjaman[];
    isPetugas: boolean;
    onPilih: (pinjaman: Pinjaman) => void;
    namaFile: string;
    // kasbon (petugas): centang pengajuan menunggu untuk disetujui sekaligus
    terpilih?: Set<number>;
    onTogglePilih?: (idPinjaman: number) => void;
    // periode tanggal pengajuan ("" = tanpa batas); data sudah difilter oleh pemanggil
    periode: { dari: string; sampai: string };
    onPeriode: (periode: { dari: string; sampai: string }) => void;
}

const formatTanggal = (t: string) => moment(t).tz("Asia/Jakarta").format("YYYY-MM-DD HH:mm");

export default function DaftarPinjamanTable({ dataAwal, isPetugas, onPilih, namaFile, terpilih, onTogglePilih, periode, onPeriode }: DaftarPinjamanTableProps) {
    const [status, setStatus] = useState("");
    // memo: formulir di atas tabel render ulang tiap ketikan, data tabel jangan ikut berganti
    // statusTampil: disetujui yang angsurannya habis / dilunasi top up = "lunas"
    const data = useMemo(
        () => (status ? dataAwal.filter((p) => statusTampil(p).kunci === status) : dataAwal) as TablePinjaman[],
        [dataAwal, status]
    );
    const progres = (p: Pinjaman) => p.status === "disetujui" || p.status === "lunas"
        ? `${progresPinjaman(p).terbayar}/${p.lamaAngsuran}`
        : "-";

    const columns: TableColumn<TablePinjaman>[] = [
        {
            header: 'ACTION',
            className: 'text-center',
            renderCell: (p) => (
                <div className="flex items-center justify-center gap-1">
                {terpilih && onTogglePilih && (
                    <span className="flex w-7 justify-center">
                        {p.status === "menunggu" && (
                            <input
                                type="checkbox"
                                className="checkbox checkbox-primary checkbox-sm"
                                checked={terpilih.has(p.idPinjaman)}
                                onChange={() => onTogglePilih(p.idPinjaman)}
                                aria-label={`Pilih ${p.noPinjaman}`}
                            />
                        )}
                    </span>
                )}
                <div className="tooltip" data-tip={isPetugas && p.status === "menunggu" ? "Proses" : "Detail"}>
                    <button
                        className="p-1.5 rounded cursor-pointer hover:bg-base-300"
                        onClick={() => onPilih(p)}
                        aria-label="Detail pengajuan"
                    >
                        {isPetugas && p.status === "menunggu" ? <ClipboardCheck size={20} /> : <Eye size={20} />}
                    </button>
                </div>
                </div>
            )
        },
        {
            header: 'NO. PENGAJUAN',
            sortKey: 'noPinjaman',
            className: 'text-center whitespace-nowrap',
            renderCell: (p) => p.noPinjaman
        },
        {
            header: 'TANGGAL',
            sortKey: 'tanggal',
            className: 'text-center whitespace-nowrap',
            renderCell: (p) => formatTanggal(p.tanggal)
        },
        ...(isPetugas ? [
            {
                header: 'ID',
                sortKey: 'kdPelanggan',
                className: 'text-center',
                renderCell: (p: TablePinjaman) => p.kdPelanggan
            },
            {
                header: 'NAMA',
                sortKey: 'nama',
                className: 'text-start min-w-[160px]',
                renderCell: (p: TablePinjaman) => p.nama
            },
            {
                header: 'DIVISI',
                sortKey: 'divisi',
                className: 'text-start',
                renderCell: (p: TablePinjaman) => p.divisi || "-"
            },
        ] as TableColumn<TablePinjaman>[] : []),
        {
            header: 'SEBESAR',
            sortKey: 'jumlah',
            className: 'text-right whitespace-nowrap',
            renderCell: (p) => p.jumlah.toLocaleString("id-ID")
        },
        {
            header: 'LAMA',
            sortKey: 'lamaAngsuran',
            className: 'text-center whitespace-nowrap',
            renderCell: (p) => `${p.lamaAngsuran} bln`
        },
        {
            header: 'BAGI HASIL',
            sortKey: 'bungaPersen',
            className: 'text-center whitespace-nowrap',
            renderCell: (p) => formatPersen(p.bungaPersen)
        },
        {
            header: 'ANGSURAN/BLN',
            sortKey: 'angsuranPerBulan',
            className: 'text-right whitespace-nowrap',
            renderCell: (p) => p.angsuranPerBulan.toLocaleString("id-ID")
        },
        {
            header: 'TOTAL BAYAR',
            sortKey: 'totalBayar',
            className: 'text-right whitespace-nowrap',
            renderCell: (p) => p.totalBayar.toLocaleString("id-ID")
        },
        {
            header: 'TERBAYAR',
            className: 'text-center whitespace-nowrap',
            renderCell: (p) => progres(p)
        },
        {
            header: 'STATUS',
            sortKey: 'status',
            className: 'text-center',
            renderCell: (p) => {
                const st = statusTampil(p);
                return (
                    <span className={cn("badge badge-sm whitespace-nowrap", warnaStatusPinjaman[st.kunci])}>
                        {st.label}
                    </span>
                );
            }
        },
        {
            header: 'DIPROSES',
            sortKey: 'userProses',
            className: 'text-center min-w-[130px]',
            renderCell: (p) => p.userProses ?? "-"
        },
    ];

    return (
        <DataTable<TablePinjaman>
            dataAwal={data}
            columns={columns}
            searchKeys={['noPinjaman', 'nama', 'kdPelanggan', 'divisi']}
            filenameExport={`Daftar_${namaFile.replace(/\s+/g, "_")}`}
            stickyHalaman
            toolbarExtra={
                <div className="flex flex-wrap items-center gap-2 text-xs max-sm:w-full">
                <span className="max-sm:w-full">Periode</span>
                <input
                    type="date"
                    className="input input-sm bg-base-200 border-0 sm:flex-1 md:min-w-[130px]"
                    value={periode.dari}
                    max={periode.sampai || undefined}
                    onChange={(e) => onPeriode({ ...periode, dari: e.target.value })}
                    aria-label="Periode dari"
                />
                <span>s/d</span>
                <input
                    type="date"
                    className="input input-sm bg-base-200 border-0 sm:flex-1 md:min-w-[130px]"
                    value={periode.sampai}
                    min={periode.dari || undefined}
                    onChange={(e) => onPeriode({ ...periode, sampai: e.target.value })}
                    aria-label="Periode sampai"
                />
                <select
                    className="select select-sm bg-base-200 border-0 max-sm:w-full"
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                    aria-label="Filter status"
                >
                    <option value="">Semua status</option>
                    <option value="menunggu">Menunggu</option>
                    <option value="disetujui">Disetujui</option>
                    <option value="ditolak">Ditolak</option>
                    <option value="batal">Dibatalkan</option>
                    <option value="lunas">Lunas</option>
                </select>
                <button
                    type="button"
                    className="btn btn-sm btn-ghost max-sm:w-full"
                    onClick={() => {
                        onPeriode({ dari: "", sampai: "" });
                        setStatus("");
                    }}
                >
                    Reset
                </button>
                </div>
            }
            excelMapping={(p, idx) => ({
                No: idx + 1,
                NoPengajuan: p.noPinjaman,
                Tanggal: formatTanggal(p.tanggal),
                ID: p.kdPelanggan,
                Nama: p.nama,
                StatusKaryawan: p.statusKaryawan,
                Divisi: p.divisi,
                TahunMasuk: p.tahunMasuk,
                Sebesar: p.jumlah,
                LamaAngsuran: p.lamaAngsuran,
                BagiHasilPersen: p.bungaPersen,
                AngsuranPerBulan: p.angsuranPerBulan,
                TotalBagiHasil: p.totalBunga,
                TopUp: p.noTopup ?? "-",
                SisaPokokTopUp: p.sisaPokokTopup,
                DanaDiterima: p.diterima,
                TotalBayar: p.totalBayar,
                Keterangan: p.keterangan,
                Terbayar: progres(p),
                Status: statusTampil(p).label,
                Diproses: p.userProses ?? "-",
            })}
            pdfMapping={(p, idx) => [
                idx + 1,
                "",
                p.noPinjaman,
                formatTanggal(p.tanggal),
                ...(isPetugas ? [p.kdPelanggan, p.nama, p.divisi || "-"] : []),
                p.jumlah,
                `${p.lamaAngsuran} bln`,
                formatPersen(p.bungaPersen),
                p.angsuranPerBulan,
                p.totalBayar,
                progres(p),
                statusTampil(p).label,
                p.userProses ?? "-",
            ]}
        />
    );
}
