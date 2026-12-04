'use client';

import DataTable, { TableColumn } from "@/src/components/ui/DataTable";
import { cn } from "@/src/lib/cn";
import { OrderBelanja } from "@/src/types/belanja";
import { ClipboardCheck, Eye } from "lucide-react";
import moment from "moment-timezone";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";

type TableOrder = OrderBelanja & Record<string, unknown>;

interface DaftarOrderTableProps {
    dataAwal: OrderBelanja[];
    status: string;
    tglDari: string;
    tglSampai: string;
    onPilih: (order: OrderBelanja) => void;
}

const labelStatus: Record<string, string> = {
    menunggu: "Menunggu",
    selesai: "Selesai",
    batal: "Dibatalkan",
};

const warnaStatus: Record<string, string> = {
    menunggu: "badge-warning",
    selesai: "badge-success",
    batal: "badge-error",
};

export default function DaftarOrderTable({ dataAwal, status, tglDari, tglSampai, onPilih }: DaftarOrderTableProps) {
    const router = useRouter();
    const pathname = usePathname();
    const [inputDari, setInputDari] = useState(tglDari);
    const [inputSampai, setInputSampai] = useState(tglSampai);

    const terapkanFilter = (statusBaru: string, dari: string, sampai: string) => {
        if (statusBaru === "menunggu") {
            router.push(pathname);
            return;
        }
        if (!dari || !sampai) return;
        router.push(`${pathname}?status=${statusBaru}&dari=${dari}&sampai=${sampai}`);
    };

    const columns: TableColumn<TableOrder>[] = [
        {
            header: 'ACTION',
            className: 'text-center',
            renderCell: (o) => (
                <div className="tooltip" data-tip={o.status === "menunggu" ? "Proses" : "Detail"}>
                    <button
                        className={cn("p-1.5 rounded cursor-pointer", "hover:bg-base-300")}
                        onClick={() => onPilih(o)}
                    >
                        {o.status === "menunggu" ? <ClipboardCheck size={20} /> : <Eye size={20} />}
                    </button>
                </div>
            )
        },
        {
            header: 'NO. ORDER',
            sortKey: 'noOrder',
            className: 'text-center',
            renderCell: (o) => o.noOrder
        },
        {
            header: 'TANGGAL',
            sortKey: 'tanggal',
            className: 'text-center whitespace-nowrap',
            renderCell: (o) => moment(o.tanggal).tz("Asia/Jakarta").format("YYYY-MM-DD HH:mm:ss")
        },
        {
            header: 'KODE PELANGGAN',
            sortKey: 'kdPelanggan',
            className: 'text-center',
            renderCell: (o) => o.kdPelanggan
        },
        {
            header: 'NAMA PELANGGAN',
            sortKey: 'namaPelanggan',
            className: 'text-start',
            renderCell: (o) => o.namaPelanggan
        },
        {
            header: 'JUMLAH ITEM',
            className: 'text-center',
            renderCell: (o) => o.items.length
        },
        {
            header: 'TOTAL',
            sortKey: 'total',
            className: 'text-right',
            renderCell: (o) => o.total.toLocaleString("id-ID")
        },
        {
            header: 'STATUS',
            sortKey: 'status',
            className: 'text-center',
            renderCell: (o) => (
                <span className={cn("badge badge-sm", warnaStatus[o.status])}>
                    {labelStatus[o.status] ?? o.status}
                </span>
            )
        },
        {
            header: 'NO. TRANSAKSI',
            sortKey: 'idTransaksi',
            className: 'text-center',
            renderCell: (o) => o.idTransaksi ?? "-"
        },
        {
            header: 'USER PROSES',
            sortKey: 'userProses',
            className: 'text-center min-w-[150px]',
            renderCell: (o) => o.userProses ?? "-"
        },
    ];

    return (
        <DataTable<TableOrder>
            dataAwal={dataAwal as TableOrder[]}
            columns={columns}
            searchKeys={['noOrder', 'namaPelanggan', 'kdPelanggan']}
            filenameExport="Daftar_Order_Belanja"
            stickyHalaman
            toolbarExtra={
                <div className="flex flex-wrap items-center gap-2 text-xs max-sm:w-full">
                    <select
                        className="select select-sm bg-base-200 border-0 max-sm:w-full"
                        value={status}
                        onChange={(e) => terapkanFilter(e.target.value, inputDari, inputSampai)}
                    >
                        <option value="menunggu">Menunggu</option>
                        <option value="selesai">Selesai</option>
                        <option value="batal">Dibatalkan</option>
                    </select>
                    {status !== "menunggu" && (
                        <>
                            <span className="max-sm:w-full">Periode</span>
                            <input
                                type="date"
                                className="input input-sm bg-base-200 border-0 sm:flex-1 md:min-w-[130px]"
                                value={inputDari}
                                max={inputSampai || undefined}
                                onChange={(e) => {
                                    setInputDari(e.target.value);
                                    terapkanFilter(status, e.target.value, inputSampai);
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
                                    terapkanFilter(status, inputDari, e.target.value);
                                }}
                            />
                        </>
                    )}
                </div>
            }
            excelMapping={(o, idx) => ({
                No: idx + 1,
                NoOrder: o.noOrder,
                Tanggal: moment(o.tanggal).tz("Asia/Jakarta").format("YYYY-MM-DD HH:mm:ss"),
                KodePelanggan: o.kdPelanggan,
                NamaPelanggan: o.namaPelanggan,
                JumlahItem: o.items.length,
                Total: o.total,
                Status: labelStatus[o.status] ?? o.status,
                NoTransaksi: o.idTransaksi ?? "-",
                UserProses: o.userProses ?? "-"
            })}
            pdfMapping={(o, idx) => [
                idx + 1,
                "",
                o.noOrder,
                moment(o.tanggal).tz("Asia/Jakarta").format("YYYY-MM-DD HH:mm:ss"),
                o.kdPelanggan,
                o.namaPelanggan,
                o.items.length,
                o.total,
                labelStatus[o.status] ?? o.status,
                o.idTransaksi ?? "-",
                o.userProses ?? "-"
            ]}
        />
    );
}
