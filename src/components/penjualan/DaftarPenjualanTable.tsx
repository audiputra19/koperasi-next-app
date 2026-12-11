'use client';

import DataTable, { TableColumn } from "@/src/components/ui/DataTable";
import { useToast } from "@/src/context/ToastContext";
import { useBoleh } from "@/src/context/HakAksesContext";
import { PenjualanService } from "@/src/features/penjualan/penjualan.service";
import { cn } from "@/src/lib/cn";
import { useKasirStore } from "@/src/store/useKasirStore";
import { SessionPayload } from "@/src/types/auth";
import { DaftarPenjualan, DataPelanggan } from "@/src/types/penjualan";
import { SquarePen, Trash2, Lock, Eye } from "lucide-react";
import Modal from "@/src/components/ui/Modal";
import DetailPenjualan from "./DetailPenjualan";
import moment from "moment-timezone";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";

type TablePenjualan = DaftarPenjualan & Record<string, unknown>;

interface DaftarPenjualanTableProps {
    batasEditHari?: string; // Pengaturan → Aturan Transaksi ("" = tanpa batas)
    dataAwal: DaftarPenjualan[];
    session: SessionPayload | null;
    tglDari: string;
    tglSampai: string;
}

export default function DaftarPenjualanTable({ dataAwal, session, tglDari, tglSampai, batasEditHari }: DaftarPenjualanTableProps) {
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
    const bolehEdit = boleh("penjualan.edit");
    const bolehHapus = boleh("penjualan.hapus");
    // tombol Lihat selalu ada (semua role yang bisa membuka halaman ini, termasuk Pengawas)
    const [dilihat, setDilihat] = useState<TablePenjualan | null>(null);
    const [loadingEditId, setLoadingEditId] = useState<string | null>(null);
    const [inputDari, setInputDari] = useState(tglDari);
    const [inputSampai, setInputSampai] = useState(tglSampai);

    const terapkanPeriode = (dari: string, sampai: string) => {
        if (!dari || !sampai) return;
        router.push(`${pathname}?dari=${dari}&sampai=${sampai}`);
    };

    const handleEdit = (p: TablePenjualan) => {
        setLoadingEditId(p.idTransaksi);

        const dataPelanggan: DataPelanggan = {
            kodePelanggan: String(p.kdPelanggan),
            namaPelanggan: String(p.namaPelanggan),
            sumberPelanggan: String(p.sumber),
        };

        useKasirStore.getState().setEditContext(
            dataPelanggan,
            String(p.metode || ""),
            String(p.tanggal || "")
        );
        router.push(`/inputKasir?id=${p.idTransaksi}`);
    };

    const handleDelete = async (idTransaksi: string) => {
        const confirmed = await konfirmasi({ judul: "Hapus Penjualan", pesan: `Transaksi ${idTransaksi} akan dihapus. Tindakan ini tidak bisa dibatalkan.`, teksYa: "Hapus", bahaya: true });
        if (!confirmed) return;

        try {
            setIsDeleting(true);

            const res = await PenjualanService.deletePenjualan(idTransaksi, session?.role, session?.nama);

            setIdDihapus((prev) => [...prev, idTransaksi]);
            router.refresh();

            showToast(res?.message || "Data transaksi berhasil dihapus.", "success");

            // alert("Data transaksi berhasil dihapus.");
        } catch (error) {
            console.error("Gagal menghapus transaksi:", error);
            showToast(error instanceof Error && error.message && !error.message.startsWith("API Error") ? error.message : "Terjadi kesalahan saat menghapus data.", "error");
        } finally {
            setIsDeleting(false);
        }
    }

    const actionColumn: TableColumn<TablePenjualan> = {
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
    
    const dataColumns: TableColumn<TablePenjualan>[] = [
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
            header: 'KODE PELANGGAN', 
            sortKey: 'kdPelanggan', 
            className: 'text-center',
            renderCell: (p) => p.kdPelanggan
        },
        { 
            header: 'NAMA PELANGGAN', 
            sortKey: 'namaPelanggan', 
            className: 'text-start',
            renderCell: (p) => p.namaPelanggan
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
            className: 'text-center min-w-[200px]',
            renderCell: (p) => p.userBuat
        },
        { 
            header: 'USER UBAH', 
            sortKey: 'userUbah', 
            className: 'text-center min-w-[200px]',
            renderCell: (p) => p.userUbah
        },
    ];

    const columns: TableColumn<TablePenjualan>[] = [actionColumn, ...dataColumns];

    return (
        <>
        <DataTable<TablePenjualan>
            dataAwal={dataAwal.filter((p) => !idDihapus.includes(p.idTransaksi)) as TablePenjualan[]}
            columns={columns}
            searchKeys={['noTransaksi', 'namaPelanggan']}
            filenameExport="Daftar_Penjualan"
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
                KodePelanggan: p.kdPelanggan,
                NamaPelanggan: p.namaPelanggan,
                total: p.total,
                UserBuat: p.userBuat,
                UserUbah: p.userUbah
            })}
            pdfMapping={(p, idx) => [
                idx + 1, 
                String(p.idTransaksi), 
                p.tanggal, 
                p.kdPelanggan,
                p.namaPelanggan,
                p.total,
                p.userBuat,
                p.userUbah
            ]}
        />
        <Modal
            isOpen={!!dilihat}
            onClose={() => setDilihat(null)}
            title="Detail Penjualan"
            subtitle={dilihat ? `No. ${dilihat.idTransaksi}` : ""}
            icon={<Eye size={20} />}
            className="max-w-[720px]"
        >
            {dilihat && <DetailPenjualan key={dilihat.idTransaksi} data={dilihat} />}
        </Modal>
        </>
    );
}