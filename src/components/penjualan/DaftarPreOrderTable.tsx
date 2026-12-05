'use client';

import { useBoleh } from "@/src/context/HakAksesContext";
import DataTable, { TableColumn } from "@/src/components/ui/DataTable";
import { cn } from "@/src/lib/cn";
import { PreOrder } from "@/src/types/belanja";
import { Eye, SquarePen, Trash2 } from "lucide-react";
import moment from "moment-timezone";

type TablePreOrder = PreOrder & Record<string, unknown>;

interface DaftarPreOrderTableProps {
    dataAwal: PreOrder[];
    onDetail: (po: PreOrder) => void;
    onEdit: (po: PreOrder) => void;
    onHapus: (po: PreOrder) => void;
    tombolAtas?: React.ReactNode;
}

export const labelStatusPreOrder: Record<string, string> = {
    akan_datang: "Akan Datang",
    berlangsung: "Berlangsung",
    berakhir: "Berakhir",
    ditutup: "Ditutup",
    batal: "Dibatalkan",
};

export const warnaStatusPreOrder: Record<string, string> = {
    akan_datang: "badge-soft badge-info",
    berlangsung: "badge-soft badge-success",
    berakhir: "badge-soft badge-neutral",
    ditutup: "badge-soft badge-warning",
    batal: "badge-soft badge-error",
};

export const formatPeriode = (po: Pick<PreOrder, "tanggalMulai" | "tanggalSelesai">) =>
    `${moment(po.tanggalMulai).tz("Asia/Jakarta").format("DD/MM/YYYY HH:mm")} - ${moment(po.tanggalSelesai).tz("Asia/Jakarta").format("DD/MM/YYYY HH:mm")}`;

export default function DaftarPreOrderTable({ dataAwal, onDetail, onEdit, onHapus, tombolAtas }: DaftarPreOrderTableProps) {
    // edit/hapus PO sesuai izin (Pengaturan → Hak Akses)
    const bolehKelola = useBoleh()("preOrder.kelola");
    const columns: TableColumn<TablePreOrder>[] = [
        {
            header: 'ACTION',
            className: 'text-center',
            renderCell: (po) => (
                <div className="flex justify-center gap-1">
                    <div className="tooltip" data-tip="Detail & Pesanan">
                        <button
                            className={cn("p-1.5 rounded cursor-pointer", "hover:bg-base-300")}
                            onClick={() => onDetail(po)}
                        >
                            <Eye size={20} />
                        </button>
                    </div>
                    {bolehKelola && po.status !== "batal" && (
                        <div className="tooltip" data-tip="Edit">
                            <button
                                className={cn("p-1.5 rounded cursor-pointer", "hover:bg-base-300")}
                                onClick={() => onEdit(po)}
                            >
                                <SquarePen size={20} />
                            </button>
                        </div>
                    )}
                    {bolehKelola && po.pesananSelesai === 0 && (
                        <div className="tooltip" data-tip="Hapus">
                            <button
                                className={cn("p-1.5 rounded cursor-pointer", "hover:bg-base-300")}
                                onClick={() => onHapus(po)}
                            >
                                <Trash2 size={20} />
                            </button>
                        </div>
                    )}
                </div>
            )
        },
        {
            header: 'NO. PO',
            sortKey: 'noPo',
            className: 'text-center whitespace-nowrap',
            renderCell: (po) => po.noPo
        },
        {
            header: 'JUDUL',
            sortKey: 'judul',
            className: 'text-start min-w-[180px]',
            renderCell: (po) => po.judul
        },
        {
            header: 'PERIODE',
            sortKey: 'tanggalMulai',
            className: 'text-center whitespace-nowrap',
            renderCell: (po) => formatPeriode(po)
        },
        {
            header: 'JUMLAH ITEM',
            className: 'text-center',
            renderCell: (po) => po.items.length
        },
        {
            header: 'PESANAN',
            sortKey: 'pesananMenunggu',
            className: 'text-center whitespace-nowrap',
            renderCell: (po) => `${po.pesananMenunggu} menunggu · ${po.pesananSelesai} selesai`
        },
        {
            header: 'TOTAL NILAI',
            sortKey: 'totalNilai',
            className: 'text-right',
            renderCell: (po) => po.totalNilai.toLocaleString("id-ID")
        },
        {
            header: 'STATUS',
            sortKey: 'status',
            className: 'text-center',
            renderCell: (po) => (
                <span className={cn("badge badge-sm whitespace-nowrap", warnaStatusPreOrder[po.status])}>
                    {labelStatusPreOrder[po.status] ?? po.status}
                </span>
            )
        },
    ];

    return (
        <DataTable<TablePreOrder>
            dataAwal={dataAwal as TablePreOrder[]}
            columns={columns}
            searchKeys={['noPo', 'judul']}
            filenameExport="Daftar_Pre_Order"
            stickyHalaman
            tombolAtas={tombolAtas}
            excelMapping={(po, idx) => ({
                No: idx + 1,
                NoPO: po.noPo,
                Judul: po.judul,
                Periode: formatPeriode(po),
                JumlahItem: po.items.length,
                PesananMenunggu: po.pesananMenunggu,
                PesananSelesai: po.pesananSelesai,
                TotalNilai: po.totalNilai,
                Status: labelStatusPreOrder[po.status] ?? po.status,
            })}
            pdfMapping={(po, idx) => [
                idx + 1,
                "",
                po.noPo,
                po.judul,
                formatPeriode(po),
                po.items.length,
                `${po.pesananMenunggu} menunggu · ${po.pesananSelesai} selesai`,
                po.totalNilai,
                labelStatusPreOrder[po.status] ?? po.status,
            ]}
        />
    );
}
