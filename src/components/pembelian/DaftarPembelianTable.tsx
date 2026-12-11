'use client';

import DataTable, { TableColumn } from "@/src/components/ui/DataTable";
import { useToast } from "@/src/context/ToastContext";
import { useBoleh } from "@/src/context/HakAksesContext";
import { PembelianService } from "@/src/features/pembelian/pembelian.service";
import { cn } from "@/src/lib/cn";
import { usePembelianStore } from "@/src/store/usePembelianStore";
import { SessionPayload } from "@/src/types/auth";
import { DaftarPembelian, DataSupplier } from "@/src/types/pembelian";
import { SquarePen, Trash2, Lock, Eye } from "lucide-react";
import Modal from "@/src/components/ui/Modal";
import DetailPembelian from "./DetailPembelian";
import moment from "moment-timezone";
import { usePathname, useRouter } from "next/navigation";
import { useMemo, useState } from "react";


type TablePembelian = DaftarPembelian & Record<string, unknown>;

interface DaftarPembelianTableProps {
    batasEditHari?: string; // Pengaturan → Aturan Transaksi ("" = tanpa batas)
    dataAwal: DaftarPembelian[];
    session: SessionPayload | null;
    tglDari: string;
    tglSampai: string;
}

export default function DaftarPembelianTable({ dataAwal, session, tglDari, tglSampai, batasEditHari }: DaftarPembelianTableProps) {
    const router = useRouter();
    const { showToast, konfirmasi } = useToast();
    const pathname = usePathname();
    const [isDeleting, setIsDeleting] = useState(false);
    // idTransaksi yang sudah berhasil dihapus: langsung disembunyikan tanpa menunggu refresh selesai
    const [idDihapus, setIdDihapus] = useState<string[]>([]);
    const isAdmin = session?.role === "Admin";
    // selain Admin: transaksi yang lebih lama dari batas tidak bisa diedit/dihapus (backend juga menolak)
    const lewatBatas = (tanggal: string) => !isAdmin && !!batasEditHari &&
        moment(tanggal).tz("Asia/Jakarta").isBefore(moment().tz("Asia/Jakarta").startOf("day").subtract(Number(batasEditHari), "days"));
    // izin dari Pengaturan → Hak Akses (Admin selalu boleh)
    const boleh = useBoleh();
    const bolehEdit = boleh("pembelian.edit");
    const bolehHapus = boleh("pembelian.hapus");
    // tombol Lihat selalu ada (semua role yang bisa membuka halaman ini, termasuk Pengawas)
    const [dilihat, setDilihat] = useState<TablePembelian | null>(null);
    const [loadingEditId, setLoadingEditId] = useState<string | null>(null);
    const [inputDari, setInputDari] = useState(tglDari);
    const [inputSampai, setInputSampai] = useState(tglSampai);

    const terapkanPeriode = (dari: string, sampai: string) => {
        if (!dari || !sampai) return;
        router.push(`${pathname}?dari=${dari}&sampai=${sampai}`);
    };

    const handleEdit = (p: TablePembelian) => {
        setLoadingEditId(p.idTransaksi);

        const dataSupplier: DataSupplier = {
            kodeSupplier: String(p.kdSupplier),
            namaSupplier: String(p.namaSupplier),
        };

        usePembelianStore.getState().setEditContext(
            dataSupplier,
            String(p.metode || ""),
            String(p.tanggal || "")
        );

        router.push(`/inputPembelian?id=${p.idTransaksi}`);
    };

    const handleDelete = async (idTransaksi: string) => {
        const confirmed = await konfirmasi({ judul: "Hapus Pembelian", pesan: `Transaksi ${idTransaksi} akan dihapus. Tindakan ini tidak bisa dibatalkan.`, teksYa: "Hapus", bahaya: true });
        if (!confirmed) return;

        try {
            setIsDeleting(true);

            const res = await PembelianService.deletePembelian(idTransaksi, session?.role, session?.nama);

            // backend mengembalikan 200 juga saat hapus ditolak (stok tidak cukup), jadi cek pesannya
            if (res?.message === "Data berhasil dihapus") {
                setIdDihapus((prev) => [...prev, idTransaksi]);
            }
            router.refresh();

            // hapus bisa ditolak (stok tidak cukup) walau status 200
            showToast(res?.message || "Data transaksi berhasil dihapus.", !res?.message || res.message === "Data berhasil dihapus" ? "success" : "warning");

            // alert("Data transaksi berhasil dihapus.");
        } catch (error) {
            console.error("Gagal menghapus transaksi:", error);
            showToast(error instanceof Error && error.message && !error.message.startsWith("API Error") ? error.message : "Terjadi kesalahan saat menghapus data.", "error");
        } finally {
            setIsDeleting(false);
        }
    }

    const actionColumn: TableColumn<TablePembelian> = {
        header: 'ACTION',
        className: 'text-center',
        renderCell: (p) => (
            <div className="flex gap-1 items-center">
                <div className="tooltip" data-tip="Lihat detail">
                    <button
                        className={cn("p-1.5 rounded cursor-pointer", "hover:bg-base-300")}
                        onClick={() => setDilihat(p)}
                    >
                        <Eye size={20} />
                    </button>
                </div>
                {(bolehEdit || bolehHapus) && lewatBatas(p.tanggal) ? (
                    <div className="tooltip" data-tip={`Terkunci: lewat batas ubah (${batasEditHari === "0" ? "hari ini" : batasEditHari + " hari"})`}>
                        <span className="inline-flex p-1.5 text-base-content/30"><Lock size={20} /></span>
                    </div>
                ) : (<>
                {bolehEdit && (
                    <div className="tooltip" data-tip="Edit">
                        <button
                            className={cn("p-1.5 rounded cursor-pointer", "hover:bg-base-300")}
                            onClick={() => handleEdit(p)}
                            disabled={loadingEditId === p.idTransaksi}
                        >
                            {loadingEditId === p.idTransaksi ? (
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
                            className={cn(
                                "p-1.5 rounded cursor-pointer",
                                "hover:bg-base-300"
                            )}
                            onClick={() => handleDelete(p.idTransaksi)}
                        >
                            <Trash2 size={20}/>
                        </button> 
                    </div>
                )}
                </>)}
            </div>
        )
    };
    
    const dataColumns: TableColumn<TablePembelian>[] = [
        { 
            header: 'NO. TRANSAKSI', 
            sortKey: 'idTransaksi', 
            className: 'text-center',
            renderCell: (p) => p.idTransaksi 
        },
        { 
            header: 'TANGGAL', 
            sortKey: 'tanggal', 
            className: 'text-center whitespace-nowrap',
            renderCell: (p) => moment(p.tanggal).tz("Asia/Jakarta").format("YYYY-MM-DD HH:mm:ss") 
        },
        { 
            header: 'KODE SUPPLIER', 
            sortKey: 'kdSupplier', 
            className: 'text-center',
            renderCell: (p) => p.kdSupplier
        },
        { 
            header: 'NAMA SUPPLIER', 
            sortKey: 'namaSupplier', 
            className: 'text-start min-w-[250px]',
            renderCell: (p) => p.namaSupplier
        },
        { 
            header: 'TOTAL', 
            sortKey: 'total', 
            className: 'text-right',
            renderCell: (p) => p.total.toLocaleString("id-ID")
        },
        { 
            header: 'USER BUAT', 
            sortKey: 'userBuat', 
            className: 'text-center',
            renderCell: (p) => p.userBuat
        },
        { 
            header: 'USER UBAH', 
            sortKey: 'userUbah', 
            className: 'text-center',
            renderCell: (p) => p.userUbah
        },
    ];

    const columns: TableColumn<TablePembelian>[] = [actionColumn, ...dataColumns];

    return (
        <>
        <DataTable<TablePembelian>
            dataAwal={dataAwal.filter((p) => !idDihapus.includes(p.idTransaksi)) as TablePembelian[]}
            columns={columns}
            searchKeys={['noTransaksi', 'namaSupplier']}
            filenameExport="Daftar_Pembelian"
            stickyHalaman
                        toolbarExtra={
                <div className="flex flex-wrap items-center gap-2 text-xs">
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
                    <button
                        className="btn btn-sm btn-ghost max-sm:w-full"
                        onClick={() => router.push(pathname)}
                    >
                        Reset
                    </button>
                </div>
            }
            excelMapping={(p, idx) => ({
                No: idx + 1,
                NoTransaksi: p.idTransaksi,
                Tanggal: p.tanggal,
                KodeSupplier: p.kdSupplier,
                NamaSupplier: p.namaSupplier,
                total: p.total,
                UserBuat: p.userBuat,
                UserUbah: p.userUbah
            })}
            pdfMapping={(p, idx) => [
                idx + 1, 
                String(p.idTransaksi), 
                p.tanggal, 
                p.kdSupplier,
                p.namaSupplier,
                p.total,
                p.userBuat,
                p.userUbah
            ]}
        />
        <Modal
            isOpen={!!dilihat}
            onClose={() => setDilihat(null)}
            title="Detail Pembelian"
            subtitle={dilihat ? `No. ${dilihat.idTransaksi}` : ""}
            icon={<Eye size={20} />}
            className="max-w-[720px]"
        >
            {dilihat && <DetailPembelian key={dilihat.idTransaksi} data={dilihat} />}
        </Modal>
        </>
    );
}