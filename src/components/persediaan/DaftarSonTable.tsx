'use client';

import DataTable, { TableColumn } from "@/src/components/ui/DataTable";
import { useToast } from "@/src/context/ToastContext";
import { useBoleh } from "@/src/context/HakAksesContext";
import { SonService } from "@/src/features/persediaan/persediaan.service";
import { cn } from "@/src/lib/cn";
import { SessionPayload } from "@/src/types/auth";
import { SonListItem } from "@/src/types/son";
import { SquarePen, Trash2, Lock } from "lucide-react";
import moment from "moment-timezone";
import { useRouter } from "next/navigation";
import { useState } from "react";

type TableSonItem = SonListItem & Record<string, unknown>;

interface DaftarSonTableProps {
    batasEditHari?: string; // Pengaturan → Aturan Transaksi ("" = tanpa batas)
    initialData: SonListItem[];
    session: SessionPayload | null;
    tombolAtas?: React.ReactNode;
}

export default function DaftarSonTable({ initialData, session, tombolAtas, batasEditHari }: DaftarSonTableProps) {
    const router = useRouter();
    const { showToast, konfirmasi } = useToast();
    const [isDeleting, setIsDeleting] = useState(false);
    // sonNumber yang sudah berhasil dihapus: langsung disembunyikan tanpa menunggu refresh selesai
    const [idDihapus, setIdDihapus] = useState<string[]>([]);
    const [loadingEditId, setLoadingEditId] = useState<string | null>(null);
    const isAdmin = session?.role === "Admin";
    // selain Admin: transaksi yang lebih lama dari batas tidak bisa diedit/dihapus (backend juga menolak)
    const lewatBatas = (tanggal: string) => !isAdmin && !!batasEditHari &&
        moment(tanggal).tz("Asia/Jakarta").isBefore(moment().tz("Asia/Jakarta").startOf("day").subtract(Number(batasEditHari), "days"));
    // izin dari Pengaturan → Hak Akses (Admin selalu boleh)
    const boleh = useBoleh();
    const bolehEdit = boleh("son.edit");
    const bolehHapus = boleh("son.hapus");
    const canEdit = bolehEdit || bolehHapus;

    const handleEdit = (row: TableSonItem) => {
        setLoadingEditId(row.sonNumber);
        // Sesuaikan route halaman edit SON sesuai project Anda
        router.push(`/inputSon?id=${encodeURIComponent(row.sonNumber)}`);
    };

    const handleDelete = async (sonNumber: string) => {
        const confirmed = await konfirmasi({ judul: "Hapus SON", pesan: `Data SON ${sonNumber} akan dihapus dan stok dikembalikan. Tindakan ini tidak bisa dibatalkan.`, teksYa: "Hapus", bahaya: true });
        if (!confirmed) return;

        try {
            setIsDeleting(true);

            const res = await SonService.deleteSon(sonNumber, session?.role, session?.nama);

            setIdDihapus((prev) => [...prev, sonNumber]);
            router.refresh();

            showToast(res?.message || "Data SON berhasil dihapus.", "success");
        } catch (error) {
            console.error("Gagal menghapus data SON:", error);
            showToast(error instanceof Error && error.message && !error.message.startsWith("API Error") ? error.message : "Terjadi kesalahan saat menghapus data.", "error");
        } finally {
            setIsDeleting(false);
        }
    };

    const actionColumn: TableColumn<TableSonItem> = {
        header: 'ACTION',
        className: 'text-center',
        renderCell: (row) => lewatBatas(row.date) ? (
            <div className="tooltip" data-tip={`Terkunci: lewat batas ubah (${batasEditHari === "0" ? "hari ini" : batasEditHari + " hari"})`}>
                <span className="inline-flex p-1.5 text-base-content/30"><Lock size={20} /></span>
            </div>
        ) : (
            <div className="flex gap-1 items-center">
                {bolehEdit && (
                    <div className="tooltip" data-tip="Edit">
                        <button
                            className={cn("p-1.5 rounded cursor-pointer", "hover:bg-base-300")}
                            onClick={() => handleEdit(row)}
                            disabled={loadingEditId === row.sonNumber}
                        >
                            {loadingEditId === row.sonNumber ? (
                                <span className="loading loading-spinner loading-xs" />
                            ) : (
                                <SquarePen size={20} />
                            )}
                        </button>
                    </div>
                )}
                {bolehHapus && (
                    <div className="tooltip" data-tip="Hapus">
                        <button
                            disabled={isDeleting}
                            className={cn("p-1.5 rounded cursor-pointer", "hover:bg-base-300")}
                            onClick={() => handleDelete(row.sonNumber)}
                        >
                            <Trash2 size={20} />
                        </button>
                    </div>
                )}
            </div>
        )
    };

    const dataColumns: TableColumn<TableSonItem>[] = [
        {
            header: 'NO SON',
            sortKey: 'sonNumber',
            className: 'text-center min-w-[120px]',
            renderCell: (row) => row.sonNumber
        },
        {
            header: 'TANGGAL',
            sortKey: 'date',
            className: 'text-center min-w-[150px] whitespace-nowrap',
            renderCell: (row) => moment(row.date).tz("Asia/Jakarta").format("YYYY-MM-DD HH:mm:ss") 
        },
        {
            header: 'TOTAL ITEM',
            sortKey: 'totalItems',
            className: 'text-center',
            renderCell: (row) => row.totalItems
        },
        {
            header: 'DIBUAT OLEH',
            sortKey: 'createdBy',
            className: 'text-center',
            renderCell: (row) => row.createdBy || "-"
        },
    ];

    const columns: TableColumn<TableSonItem>[] = canEdit
        ? [actionColumn, ...dataColumns]
        : dataColumns;

    return (
        <DataTable<TableSonItem>
            dataAwal={initialData.filter((row) => !idDihapus.includes(row.sonNumber)) as TableSonItem[]}
            columns={columns}
            searchKeys={['sonNumber']}
            filenameExport="Daftar_SON"
            stickyHalaman
            tombolAtas={tombolAtas}
            excelMapping={(row, idx) => ({
                No: idx + 1,
                NoSon: row.sonNumber,
                Tanggal: row.date,
                TotalItem: row.totalItems,
                DibuatOleh: row.createdBy || "-",
            })}
            pdfMapping={(row, idx) => [
                idx + 1,
                row.sonNumber,
                row.date,
                row.totalItems,
                row.createdBy || "-",
            ]}
        />
    );
}