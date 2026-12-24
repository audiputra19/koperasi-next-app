'use client';

import DataTable, { TableColumn } from "@/src/components/ui/DataTable";
import { formatPersen, KOLOM_CARI_PINJAMAN, progresPinjaman, statusTampil } from "@/src/features/pinjaman/simulasi";
import { cn } from "@/src/lib/cn";
import { Pinjaman } from "@/src/types/pinjaman";
import { ClipboardCheck, Eye, RotateCcw, SquarePen } from "lucide-react";
import moment from "moment-timezone";
import { useMemo, useState, type ReactNode } from "react";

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
    // kasbon (izin kasbon.kelola): edit pengajuan menunggu / disetujui milik siapa pun
    onEdit?: (pinjaman: Pinjaman) => void;
    // periode tanggal pengajuan ("" = tanpa batas); data sudah difilter oleh pemanggil
    periode: { dari: string; sampai: string };
    onPeriode: (periode: { dari: string; sampai: string }) => void;
    // kasbon (petugas): tombol cetak daftar, mengikuti status & pencarian tabel
    tombolCetak?: (filter: { status: string; cari: string }) => ReactNode;
}

const formatTanggal = (t: string) => moment(t).tz("Asia/Jakarta").format("YYYY-MM-DD HH:mm");

export default function DaftarPinjamanTable({ dataAwal, isPetugas, onPilih, namaFile, terpilih, onTogglePilih, onEdit, periode, onPeriode, tombolCetak }: DaftarPinjamanTableProps) {
    const [status, setStatus] = useState("");
    const [cari, setCari] = useState("");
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
                {onEdit && (p.status === "menunggu" || p.status === "disetujui" ? (
                    <div className="tooltip" data-tip="Edit">
                        <button
                            className="p-1.5 rounded cursor-pointer hover:bg-base-300"
                            onClick={() => onEdit(p)}
                            aria-label={`Edit ${p.noPinjaman}`}
                        >
                            <SquarePen size={20} />
                        </button>
                    </div>
                ) : <span className="w-8" />)}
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
            searchKeys={KOLOM_CARI_PINJAMAN}
            onCari={setCari}
            filenameExport={`Daftar_${namaFile.replace(/\s+/g, "_")}`}
            stickyHalaman
            toolbarExtra={
                // lg (sebaris dengan search, ruang sempit): 2 baris sama lebar; xl: 1 baris; HP/tablet: baris sendiri
                <div className="flex flex-wrap items-center gap-2 max-lg:w-full lg:w-[300px] lg:justify-end xl:w-auto xl:flex-nowrap">
                    <div className="flex h-8 min-w-0 items-center gap-1.5 rounded-lg bg-base-200 px-2.5 text-xs max-sm:w-full sm:flex-1 lg:basis-full xl:basis-auto xl:flex-none">
                        <input
                            type="date"
                            className="min-w-[104px] flex-1 bg-transparent outline-none xl:w-[112px] xl:flex-none"
                            value={periode.dari}
                            max={periode.sampai || undefined}
                            onChange={(e) => onPeriode({ ...periode, dari: e.target.value })}
                            aria-label="Periode dari"
                            title="Tanggal pengajuan dari"
                        />
                        <span className="shrink-0 text-base-content/40">–</span>
                        <input
                            type="date"
                            className="min-w-[104px] flex-1 bg-transparent outline-none xl:w-[112px] xl:flex-none"
                            value={periode.sampai}
                            min={periode.dari || undefined}
                            onChange={(e) => onPeriode({ ...periode, sampai: e.target.value })}
                            aria-label="Periode sampai"
                            title="Tanggal pengajuan sampai"
                        />
                    </div>
                    <select
                        className="select select-sm h-8 min-w-0 flex-1 border-0 bg-base-200 text-xs sm:w-[150px] sm:flex-none lg:w-auto lg:flex-1 xl:w-[140px] xl:flex-none"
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
                        className="btn btn-sm btn-ghost btn-square h-8 shrink-0"
                        disabled={!periode.dari && !periode.sampai && !status}
                        onClick={() => {
                            onPeriode({ dari: "", sampai: "" });
                            setStatus("");
                        }}
                        aria-label="Reset filter"
                        title="Reset filter"
                    >
                        <RotateCcw size={15} />
                    </button>
                    {tombolCetak?.({ status, cari })}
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
