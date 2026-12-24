'use client';

import DataTable, { TableColumn } from "@/src/components/ui/DataTable";
import { useToast } from "@/src/context/ToastContext";
import { useBoleh } from "@/src/context/HakAksesContext";
import { ItemService } from "@/src/features/menu/item/item.service";
import { cn } from "@/src/lib/cn";
import { SessionPayload } from "@/src/types/auth";
import { DaftarItem } from "@/src/types/menu";
import { FileText, History, SquarePen, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

type TableItem = DaftarItem & Record<string, unknown>;

// habis = stok 0 atau minus, menipis = masih ada tapi sudah di batas stok minimum
type KondisiStok = "habis" | "menipis" | "aman";
const kondisiStok = (p: DaftarItem): KondisiStok =>
    Number(p.stok) <= 0 ? "habis" : Number(p.stok) <= Number(p.stokMinimal) ? "menipis" : "aman";

interface DaftarItemTableProps {
    dataAwal: DaftarItem[];
    onEdit: (item: DaftarItem) => void;
    onStock: (item: DaftarItem) => void;
    onHistory: (item: DaftarItem) => void;
    session: SessionPayload | null;
    tombolAtas?: React.ReactNode;
}

export default function DaftarItemTable({ dataAwal, onEdit, onStock, onHistory, session, tombolAtas }: DaftarItemTableProps) {
    const router = useRouter();
    const { showToast, konfirmasi } = useToast();
    const [isDeleting, setIsDeleting] = useState(false);
    // kode item yang sudah berhasil dihapus: langsung disembunyikan tanpa menunggu refresh selesai
    const [idDihapus, setIdDihapus] = useState<string[]>([]);
    // izin dari Pengaturan → Hak Akses (Admin selalu boleh)
    const boleh = useBoleh();
    const bolehEdit = boleh("item.edit");
    const bolehHapus = boleh("item.hapus");
    const canEdit = bolehEdit || bolehHapus;
    // filter kondisi stok ("" = semua), ikut ke Excel/PDF
    const [stok, setStok] = useState<KondisiStok | "">("");
    const daftarItem = dataAwal.filter((p) => !idDihapus.includes(p.kode));
    const jumlahStok = { habis: 0, menipis: 0, aman: 0 };
    daftarItem.forEach((p) => { jumlahStok[kondisiStok(p)]++; });

    const handleDelete = async (kode: string) => {
        const confirmed = await konfirmasi({ judul: "Hapus Item", pesan: "Item ini akan dihapus. Tindakan ini tidak bisa dibatalkan.", teksYa: "Hapus", bahaya: true });
        if (!confirmed) return;

        try {
            setIsDeleting(true);

            const res = await ItemService.deleteItem(kode, session?.role, session?.nama);

            setIdDihapus((prev) => [...prev, kode]);
            router.refresh();

            showToast(res?.message || "Data item berhasil dihapus.", "success");

            // alert("Data item berhasil dihapus.");
        } catch (error) {
            console.error("Gagal menghapus item:", error);
            showToast("Terjadi kesalahan saat menghapus data.", "error");
        } finally {
            setIsDeleting(false);
        }
    }

    const actionColumn: TableColumn<TableItem> = {
        header: 'ACTION',
        className: 'text-center',
        renderCell: (p) => (
            <div className="flex gap-1 items-center">
                <div className="tooltip" data-tip="Kartu Stok">
                    <button
                        className={cn(
                            "p-1.5 rounded cursor-pointer",
                            "hover:bg-base-300"
                        )}
                        onClick={() => onStock(p)}
                    >
                        <FileText size={20}/>
                    </button>
                </div>
                <div className="tooltip" data-tip="History Harga">
                    <button
                        className={cn(
                            "p-1.5 rounded cursor-pointer",
                            "hover:bg-base-300"
                        )}
                        onClick={() => onHistory(p)}
                    >
                        <History size={20}/>
                    </button>
                </div>
                {bolehEdit && (
                    <div className="tooltip" data-tip="Edit">
                        <button
                            className={cn(
                                "p-1.5 rounded cursor-pointer",
                                "hover:bg-base-300"
                            )}
                            onClick={() => onEdit(p)}
                        >
                            <SquarePen size={20}/>
                        </button>
                    </div>
                )}
                {bolehHapus && (
                    <div className="tooltip" data-tip="Hapus">
                        <button 
                            disabled={isDeleting}
                            className={cn(
                                "p-1.5 rounded cursor-pointer",
                                "hover:bg-base-300"
                            )}
                            onClick={() => handleDelete(p.kode)}
                        >
                            <Trash2 size={20}/>
                        </button> 
                    </div>
                )}
            </div>
        )
    };

    const dataColumns: TableColumn<TableItem>[] = [
        { 
            header: 'KODE', 
            sortKey: 'kode', 
            className: 'text-center min-w-[100px]',
            renderCell: (p) => p.kode 
        },
        { 
            header: 'BARCODE', 
            sortKey: 'barcode', 
            className: 'text-center',
            renderCell: (p) => p.barcode 
        },
        { 
            header: 'NAMA ITEM', 
            sortKey: 'nama', 
            className: 'text-start min-w-[250px]',
            renderCell: (p) => p.nama
        },
        { 
            header: 'STOK', 
            sortKey: 'stok', 
            className: 'text-center',
            renderCell: (p) => p.stok
        },
        { 
            header: 'SATUAN', 
            sortKey: 'satuan', 
            className: 'text-center',
            renderCell: (p) => p.satuan 
        },
        { 
            header: 'RAK', 
            sortKey: 'rak', 
            className: 'text-center',
            renderCell: (p) => p.rak 
        },
        { 
            header: 'JENIS', 
            sortKey: 'jenis', 
            className: 'text-center',
            renderCell: (p) => p.jenis 
        },
        { 
            header: 'HARGA BELI', 
            sortKey: 'hargaBeli', 
            className: 'text-right',
            renderCell: (p) => p.hargaBeli.toLocaleString("id-ID")
        },
        { 
            header: 'HARGA JUAL', 
            sortKey: 'hargaJual', 
            className: 'text-right',
            renderCell: (p) => p.hargaJual.toLocaleString("id-ID")
        },
        { 
            header: 'STOK MINIMUM', 
            sortKey: 'stokMinimal', 
            className: 'text-center',
            renderCell: (p) => p.stokMinimal 
        },
        { 
            header: 'STATUS JUAL', 
            sortKey: 'status', 
            className: 'text-center',
            renderCell: (p) => p.status === 1 ? "Masih Dijual" : "Tidak Dijual"
        },
    ];

    const columns: TableColumn<TableItem>[] = canEdit
        ? [actionColumn, ...dataColumns]
        : dataColumns;

    return (
        <DataTable<TableItem>
            dataAwal={(stok ? daftarItem.filter((p) => kondisiStok(p) === stok) : daftarItem) as TableItem[]}
            columns={columns}
            searchKeys={['kode', 'nama']}
            filenameExport="Daftar_Item"
            stickyHalaman
            tombolAtas={tombolAtas}
            toolbarExtra={
                <select
                    aria-label="Filter stok"
                    className="select select-sm bg-base-200 border-0 w-full lg:w-[170px]"
                    value={stok}
                    onChange={(e) => setStok(e.target.value as KondisiStok | "")}
                >
                    <option value="">Semua Stok ({daftarItem.length})</option>
                    <option value="habis">Stok Habis ({jumlahStok.habis})</option>
                    <option value="menipis">Stok Menipis ({jumlahStok.menipis})</option>
                    <option value="aman">Stok Aman ({jumlahStok.aman})</option>
                </select>
            }
            excelMapping={(p, idx) => ({
                No: idx + 1,
                Kode: p.kode,
                Barcode: p.barcode, 
                NamaItem: p.nama, 
                Stok: p.stok, 
                Satuan: p.satuan,
                Rak: p.rak,
                Jenis: p.jenis,
                HargaBeli: p.hargaBeli,
                HargaJual: p.hargaJual,
                StokMinimum: p.stokMinimal,
                StatusJual: p.status === 1 ? "Masih Dijual" : "Tidak Dijual"
            })}
            pdfMapping={(p, idx) => [
                idx + 1, 
                String(p.kode), 
                p.barcode, 
                p.nama, 
                p.stok, 
                p.satuan,
                p.rak,
                p.jenis,
                p.hargaBeli,
                p.hargaJual,
                p.stokMinimal,
                p.status === 1 ? "Masih Dijual" : "Tidak Dijual"
            ]}
        />
    );
}