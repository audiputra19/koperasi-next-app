'use client';

import { useBoleh } from "@/src/context/HakAksesContext";
import DaftarPreOrderTable from "@/src/components/penjualan/DaftarPreOrderTable";
import { Button } from "@/src/components/ui/Button";
import Modal from "@/src/components/ui/Modal";
import { useToast } from "@/src/context/ToastContext";
import { hapusPreOrder } from "@/src/features/penjualan/action";
import { cn } from "@/src/lib/cn";
import { DaftarItem, DaftarPelanggan } from "@/src/types/menu";
import { PesananPreOrder, PreOrder } from "@/src/types/belanja";
import { CalendarPlus, ClipboardList, ClipboardPen, LayoutList, Plus, SquarePen } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import DetailPreOrder from "./DetailPreOrder";
import FormPreOrder from "./FormPreOrder";
import PreOrderAnggotaClient from "./PreOrderAnggotaClient";

interface PreOrderAdminClientProps {
    tab: "kelola" | "isi";
    daftarPreOrder: PreOrder[];
    daftarItem: DaftarItem[];
    preOrderDipilih: PreOrder | null;
    daftarPesanan: PesananPreOrder[];
    daftarPelanggan: DaftarPelanggan[];
    pesananSaya: PesananPreOrder[];
}

export default function PreOrderAdminClient({
    tab, daftarPreOrder, daftarItem, preOrderDipilih, daftarPesanan, daftarPelanggan, pesananSaya
}: PreOrderAdminClientProps) {
    // buat/edit/hapus PO sesuai izin (Pengaturan → Hak Akses)
    const bolehKelola = useBoleh()("preOrder.kelola");
    const router = useRouter();
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [poEdit, setPoEdit] = useState<PreOrder | null>(null);
    const [idDihapus, setIdDihapus] = useState<number[]>([]);
    const hapusRef = useRef(false);
    const { showToast, konfirmasi } = useToast();

    const handleHapus = async (po: PreOrder) => {
        if (hapusRef.current) return;

        const jumlahPesanan = po.pesananMenunggu;
        const pesan = jumlahPesanan > 0
            ? `Hapus pre order ${po.noPo}? ${jumlahPesanan} pesanan anggota yang menunggu ikut terhapus.`
            : `Hapus pre order ${po.noPo}?`;
        if (!(await konfirmasi({ judul: "Hapus Pre Order", pesan, teksYa: "Hapus", bahaya: true }))) return;

        hapusRef.current = true;
        try {
            const result = await hapusPreOrder(po.idPo);
            if (result.error) {
                showToast(result.error, "error");
                return;
            }
            setIdDihapus((prev) => [...prev, po.idPo]);
            showToast(result.success || "Pre order dihapus.", "success");
            if (preOrderDipilih?.idPo === po.idPo) router.push("/preOrder");
            router.refresh();
        } finally {
            hapusRef.current = false;
        }
    };

    const bukaForm = (po: PreOrder | null) => {
        setPoEdit(po);
        setIsFormOpen(true);
    };

    const tutupForm = () => {
        setIsFormOpen(false);
        setPoEdit(null);
    };

    return (
        <div className="flex flex-col gap-3 w-full max-w-[1440px]">
            {/* admin/kasir juga karyawan: bisa memesan untuk diri sendiri di tab "Isi Pre Order" */}
            <div className="overflow-hidden rounded-2xl border border-base-300 bg-base-100 shadow-sm">
                <div className="h-1.5 bg-linear-to-r from-primary to-blue-400" />
                <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
                    <div className="flex items-center gap-4 min-w-0">
                        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-primary to-blue-400 text-primary-content shadow-md shadow-primary/25">
                            <ClipboardList size={24} />
                        </span>
                        <div className="min-w-0">
                            <h1 className="text-xl font-bold">Pre Order</h1>
                            <p className="text-sm text-base-content/60">
                                {tab === "isi" ? "Pesan barang untuk diri sendiri selama periode berlangsung." : "Buat pre order, pantau kuota & proses pesanan anggota."}
                            </p>
                        </div>
                    </div>
                    <div role="tablist" className="flex w-full min-w-0 gap-1 rounded-xl bg-base-200 p-1 sm:w-fit sm:shrink-0">
                        <Link
                            href="/preOrder"
                            role="tab"
                            className={cn(
                                "flex min-w-0 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-2 py-2 text-xs font-semibold transition-colors sm:flex-none sm:gap-2 sm:px-4 sm:text-sm",
                                tab === "kelola"
                                    ? "bg-linear-to-r from-primary to-blue-400 text-primary-content shadow-md shadow-primary/25"
                                    : "text-base-content/60 hover:bg-base-100 hover:text-base-content"
                            )}
                        >
                            <LayoutList size={16} className="shrink-0" /> <span className="truncate">Kelola<span className="hidden min-[380px]:inline"> Pre Order</span></span>
                        </Link>
                        <Link
                            href="/preOrder?tab=isi"
                            role="tab"
                            className={cn(
                                "flex min-w-0 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-2 py-2 text-xs font-semibold transition-colors sm:flex-none sm:gap-2 sm:px-4 sm:text-sm",
                                tab === "isi"
                                    ? "bg-linear-to-r from-primary to-blue-400 text-primary-content shadow-md shadow-primary/25"
                                    : "text-base-content/60 hover:bg-base-100 hover:text-base-content"
                            )}
                        >
                            <ClipboardPen size={16} className="shrink-0" /> <span className="truncate">Isi Pre Order</span>
                        </Link>
                    </div>
                </div>
            </div>

            {tab === "isi" ? (
                <PreOrderAnggotaClient
                    tanpaJudul
                    daftarPreOrder={daftarPreOrder.filter((po) => po.status === "berlangsung")}
                    pesananSaya={pesananSaya}
                />
            ) : preOrderDipilih ? (
                <DetailPreOrder
                    po={preOrderDipilih}
                    daftarPesanan={daftarPesanan}
                    daftarItem={daftarItem}
                    daftarPelanggan={daftarPelanggan}
                    onEdit={() => bukaForm(preOrderDipilih)}
                    onHapus={() => handleHapus(preOrderDipilih)}
                    pauseRefresh={isFormOpen}
                />
            ) : (
                <>
                    {/* tombol Buat Pre Order ikut melayang ke toolbar tabel saat di-scroll */}
                    <DaftarPreOrderTable
                        tombolAtas={bolehKelola ? (
                            <Button
                                className="flex gap-2 whitespace-nowrap"
                                variant="primary"
                                size="sm"
                                onClick={() => bukaForm(null)}
                            >
                                <Plus size={18} />
                                Buat Pre Order
                            </Button>
                        ) : undefined}
                        dataAwal={daftarPreOrder.filter((po) => !idDihapus.includes(po.idPo))}
                        onHapus={handleHapus}
                        onDetail={(po) => router.push(`/preOrder?id=${po.idPo}`)}
                        onEdit={(po) => bukaForm(po)}
                    />
                </>
            )}

            <Modal
                isOpen={isFormOpen}
                onClose={tutupForm}
                title={poEdit ? "Edit Pre Order" : "Buat Pre Order"}
                subtitle={poEdit ? `${poEdit.judul} · ${poEdit.noPo}` : "Atur periode dan item yang bisa dipesan anggota"}
                icon={poEdit ? <SquarePen size={20} /> : <CalendarPlus size={20} />}
                className="max-w-[850px]"
            >
                {isFormOpen && (
                    <FormPreOrder
                        initialData={poEdit}
                        daftarItem={daftarItem}
                        onSuccess={() => {
                            tutupForm();
                            router.refresh();
                        }}
                    />
                )}
            </Modal>
        </div>
    );
}
