'use client';

import DataTable, { TableColumn } from "@/src/components/ui/DataTable";
import { formatRupiah, INFO_JENIS, KOLOM_CARI_PINJAMAN, progresPinjaman } from "@/src/features/pinjaman/simulasi";
import { cn } from "@/src/lib/cn";
import { JenisPinjaman, Pinjaman } from "@/src/types/pinjaman";
import { Eye } from "lucide-react";
import moment from "moment-timezone";
import { useMemo } from "react";

type BarisBerjalan = Pinjaman & { terbayar: number; sisaPokok: number; pokokPerBulan: number } & Record<string, unknown>;

interface DaftarPinjamanBerjalanTableProps {
    jenis: JenisPinjaman;
    dataAwal: Pinjaman[]; // disetujui & belum lunas
    isPetugas: boolean;
    onPilih: (pinjaman: Pinjaman) => void;
}

const angka = (n: number) => Math.round(n).toLocaleString("id-ID");
// tanggal pinjaman = tanggal acc (dasar bulan angsuran)
const tgl = (p: Pinjaman) => moment(p.tanggalProses ?? p.tanggal).tz("Asia/Jakarta").format("DD/MM/YYYY");

// pinjaman yang masih diangsur: tanggal, nominal, lama, pokok per bulan & sisa pokok
export default function DaftarPinjamanBerjalanTable({ jenis, dataAwal, isPetugas, onPilih }: DaftarPinjamanBerjalanTableProps) {
    const adaBagiHasil = !INFO_JENIS[jenis].tanpaBagiHasil;
    const data = useMemo(() => dataAwal.map((p) => {
        const { terbayar, sisaPokok } = progresPinjaman(p);
        return { ...p, terbayar, sisaPokok, pokokPerBulan: Math.round(p.jumlah / p.lamaAngsuran) } as BarisBerjalan;
    }), [dataAwal]);
    const jumlah = (kunci: "jumlah" | "pokokPerBulan" | "sisaPokok") => data.reduce((s, p) => s + p[kunci], 0);

    const columns: TableColumn<BarisBerjalan>[] = [
        {
            header: 'ACTION',
            className: 'text-center',
            renderCell: (p) => (
                <div className="tooltip" data-tip="Detail">
                    <button className="p-1.5 rounded cursor-pointer hover:bg-base-300" onClick={() => onPilih(p)} aria-label="Detail pinjaman">
                        <Eye size={20} />
                    </button>
                </div>
            )
        },
        ...(isPetugas ? [
            { header: 'NAMA', sortKey: 'nama', className: 'text-start min-w-[160px]', renderCell: (p: BarisBerjalan) => p.nama },
        ] as TableColumn<BarisBerjalan>[] : []),
        { header: 'NO. PINJAMAN', sortKey: 'noPinjaman', className: 'text-center whitespace-nowrap', renderCell: (p) => p.noPinjaman },
        { header: 'TGL PINJAMAN', sortKey: 'tanggalProses', className: 'text-center whitespace-nowrap', renderCell: tgl },
        { header: 'NOMINAL', sortKey: 'jumlah', className: 'text-right font-semibold whitespace-nowrap', renderCell: (p) => angka(p.jumlah) },
        { header: 'LAMA', sortKey: 'lamaAngsuran', className: 'text-center whitespace-nowrap', renderCell: (p) => `${p.lamaAngsuran} bln` },
        { header: 'POKOK/BLN', sortKey: 'pokokPerBulan', className: 'text-right whitespace-nowrap', renderCell: (p) => angka(p.pokokPerBulan) },
        ...(adaBagiHasil ? [
            { header: 'ANGSURAN/BLN', sortKey: 'angsuranPerBulan', className: 'text-right whitespace-nowrap', renderCell: (p: BarisBerjalan) => angka(p.angsuranPerBulan) },
        ] as TableColumn<BarisBerjalan>[] : []),
        { header: 'TERBAYAR', sortKey: 'terbayar', className: 'text-center whitespace-nowrap', renderCell: (p) => `${p.terbayar}/${p.lamaAngsuran}` },
        { header: 'SISA POKOK', sortKey: 'sisaPokok', className: 'text-right font-semibold whitespace-nowrap', renderCell: (p) => angka(p.sisaPokok) },
    ];

    return (
        <div className="flex flex-col gap-3">
            <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
                {[
                    { judul: "Pinjaman Berjalan", nilai: `${data.length} pinjaman` },
                    { judul: "Total Nominal", nilai: formatRupiah(jumlah("jumlah")) },
                    { judul: "Pokok per Bulan", nilai: formatRupiah(jumlah("pokokPerBulan")) },
                    { judul: "Sisa Pokok", nilai: formatRupiah(jumlah("sisaPokok")), utama: true },
                ].map((k) => (
                    <div key={k.judul} className={cn("min-w-0 rounded-xl border border-base-300 px-3 py-2.5 shadow-sm", k.utama ? "bg-primary/10" : "bg-base-100")}>
                        <p className="truncate text-xs text-base-content/60">{k.judul}</p>
                        <p className={cn("truncate text-sm font-bold sm:text-base", k.utama && "text-primary")}>{k.nilai}</p>
                    </div>
                ))}
            </div>
            <DataTable<BarisBerjalan>
                dataAwal={data}
                columns={columns}
                searchKeys={KOLOM_CARI_PINJAMAN}
                filenameExport={`${INFO_JENIS[jenis].nama.replace(/\s+/g, "_")}_Berjalan`}
                stickyHalaman
                excelMapping={(p, idx) => ({
                    No: idx + 1,
                    ID: p.kdPelanggan,
                    Nama: p.nama,
                    Divisi: p.divisi,
                    NoPinjaman: p.noPinjaman,
                    TanggalPinjaman: tgl(p),
                    Nominal: p.jumlah,
                    LamaBulan: p.lamaAngsuran,
                    PokokPerBulan: p.pokokPerBulan,
                    BagiHasilPersen: p.bungaPersen,
                    AngsuranPerBulan: p.angsuranPerBulan,
                    Terbayar: `${p.terbayar}/${p.lamaAngsuran}`,
                    SisaPokok: p.sisaPokok,
                })}
                pdfMapping={(p, idx) => [
                    idx + 1, "", ...(isPetugas ? [p.nama] : []), p.noPinjaman, tgl(p), angka(p.jumlah), `${p.lamaAngsuran} bln`, angka(p.pokokPerBulan),
                    ...(adaBagiHasil ? [angka(p.angsuranPerBulan)] : []), `${p.terbayar}/${p.lamaAngsuran}`, angka(p.sisaPokok),
                ]}
            />
        </div>
    );
}
