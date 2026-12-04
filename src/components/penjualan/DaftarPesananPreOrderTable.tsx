'use client';

import DataTable, { TableColumn } from "@/src/components/ui/DataTable";
import { cn } from "@/src/lib/cn";
import { PesananPreOrder } from "@/src/types/belanja";
import { ClipboardCheck, Eye } from "lucide-react";
import moment from "moment-timezone";
import { useMemo, useState } from "react";

type TablePesanan = PesananPreOrder & Record<string, unknown>;

interface DaftarPesananPreOrderTableProps {
    dataAwal: PesananPreOrder[];
    onPilih: (pesanan: PesananPreOrder) => void;
    filenameExport?: string;
}

export const labelStatusPesanan: Record<string, string> = {
    menunggu: "Menunggu",
    selesai: "Selesai",
    batal: "Dibatalkan",
};

export const warnaStatusPesanan: Record<string, string> = {
    menunggu: "badge-soft badge-warning",
    selesai: "badge-soft badge-success",
    batal: "badge-soft badge-error",
};

const ringkasItem = (p: PesananPreOrder) =>
    p.items.map((item) => `${item.namaItem} (${item.jumlah} ${item.satuan})`).join(", ");

export default function DaftarPesananPreOrderTable({ dataAwal, onPilih, filenameExport = "Pesanan_Pre_Order" }: DaftarPesananPreOrderTableProps) {
    const [status, setStatus] = useState("");

    const dataTampil = useMemo(
        () => status ? dataAwal.filter((p) => p.status === status) : dataAwal,
        [dataAwal, status]
    );

    const columns: TableColumn<TablePesanan>[] = [
        {
            header: 'ACTION',
            className: 'text-center',
            renderCell: (p) => (
                <div className="tooltip" data-tip={p.status === "menunggu" ? "Proses" : "Detail"}>
                    <button
                        className={cn("p-1.5 rounded cursor-pointer", "hover:bg-base-300")}
                        onClick={() => onPilih(p)}
                    >
                        {p.status === "menunggu" ? <ClipboardCheck size={20} /> : <Eye size={20} />}
                    </button>
                </div>
            )
        },
        {
            header: 'NO. PESANAN',
            sortKey: 'noPesanan',
            className: 'text-center whitespace-nowrap',
            renderCell: (p) => p.noPesanan
        },
        {
            header: 'TANGGAL',
            sortKey: 'tanggal',
            className: 'text-center whitespace-nowrap',
            renderCell: (p) => moment(p.tanggalUbah ?? p.tanggal).tz("Asia/Jakarta").format("YYYY-MM-DD HH:mm")
        },
        {
            header: 'KODE PELANGGAN',
            sortKey: 'kdPelanggan',
            className: 'text-center',
            renderCell: (p) => p.kdPelanggan
        },
        {
            header: 'NAMA PELANGGAN',
            sortKey: 'namaPelanggan',
            className: 'text-start min-w-[150px]',
            renderCell: (p) => p.namaPelanggan
        },
        {
            header: 'PESANAN',
            className: 'text-start min-w-[200px]',
            renderCell: (p) => ringkasItem(p)
        },
        {
            header: 'TOTAL',
            sortKey: 'total',
            className: 'text-right',
            renderCell: (p) => p.total.toLocaleString("id-ID")
        },
        {
            header: 'STATUS',
            sortKey: 'status',
            className: 'text-center',
            renderCell: (p) => (
                <span className={cn("badge badge-sm", warnaStatusPesanan[p.status])}>
                    {labelStatusPesanan[p.status] ?? p.status}
                </span>
            )
        },
        {
            header: 'NO. TRANSAKSI',
            sortKey: 'idTransaksi',
            className: 'text-center whitespace-nowrap',
            renderCell: (p) => p.idTransaksi ?? "-"
        },
    ];

    return (
        <DataTable<TablePesanan>
            dataAwal={dataTampil as TablePesanan[]}
            columns={columns}
            searchKeys={['noPesanan', 'namaPelanggan', 'kdPelanggan']}
            filenameExport={filenameExport}
            stickyHalaman
            toolbarExtra={
                <div className="flex flex-wrap items-center gap-2 text-xs max-sm:w-full">
                    <select
                        className="select select-sm bg-base-200 border-0 max-sm:w-full"
                        value={status}
                        onChange={(e) => setStatus(e.target.value)}
                    >
                        <option value="">Semua Status</option>
                        <option value="menunggu">Menunggu</option>
                        <option value="selesai">Selesai</option>
                        <option value="batal">Dibatalkan</option>
                    </select>
                </div>
            }
            excelMapping={(p, idx) => ({
                No: idx + 1,
                NoPesanan: p.noPesanan,
                Tanggal: moment(p.tanggalUbah ?? p.tanggal).tz("Asia/Jakarta").format("YYYY-MM-DD HH:mm"),
                KodePelanggan: p.kdPelanggan,
                NamaPelanggan: p.namaPelanggan,
                Pesanan: ringkasItem(p),
                Catatan: p.catatan ?? "",
                Total: p.total,
                Status: labelStatusPesanan[p.status] ?? p.status,
                NoTransaksi: p.idTransaksi ?? "-",
            })}
            pdfMapping={(p, idx) => [
                idx + 1,
                "",
                p.noPesanan,
                moment(p.tanggalUbah ?? p.tanggal).tz("Asia/Jakarta").format("YYYY-MM-DD HH:mm"),
                p.kdPelanggan,
                p.namaPelanggan,
                ringkasItem(p),
                p.total,
                labelStatusPesanan[p.status] ?? p.status,
                p.idTransaksi ?? "-",
            ]}
        />
    );
}
