'use client';

import DaftarPreOrderTable from "@/src/components/penjualan/DaftarPreOrderTable";
import { Button } from "@/src/components/ui/Button";
import Modal from "@/src/components/ui/Modal";
import { useToast } from "@/src/context/ToastContext";
import { hapusPreOrder } from "@/src/features/penjualan/action";
import { cn } from "@/src/lib/cn";
import { DaftarItem, DaftarPelanggan } from "@/src/types/menu";
import { PesananPreOrder, PreOrder } from "@/src/types/belanja";
import { Plus } from "lucide-react";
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
    const router = useRouter();
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [poEdit, setPoEdit] = useState<PreOrder | null>(null);
    const [idDihapus, setIdDihapus] = useState<number[]>([]);
    const hapusRef = useRef(false);
    const { showToast } = useToast();

    const handleHapus = async (po: PreOrder) => {
        if (hapusRef.current) return;

        const jumlahPesanan = po.pesananMenunggu;
        const pesan = jumlahPesanan > 0
            ? `Hapus pre order ${po.noPo}? ${jumlahPesanan} pesanan anggota yang menunggu ikut terhapus.`
            : `Hapus pre order ${po.noPo}?`;
        if (!window.confirm(pesan)) return;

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
        <div className="flex flex-col gap-3 w-full max-w-[1000px]">
            {/* admin/kasir juga karyawan: bisa memesan untuk diri sendiri di tab "Isi Pre Order" */}
            <div role="tablist" className="tabs tabs-box w-fit">
                <Link href="/preOrder" role="tab" className={cn("tab", tab === "kelola" && "tab-active")}>
                    Kelola Pre Order
                </Link>
                <Link href="/preOrder?tab=isi" role="tab" className={cn("tab", tab === "isi" && "tab-active")}>
                    Isi Pre Order
                </Link>
            </div>

            {tab === "isi" ? (
                <PreOrderAnggotaClient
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
                    <div className="flex justify-end">
                        <Button
                            className="flex gap-2"
                            variant="primary"
                            size="sm"
                            onClick={() => bukaForm(null)}
                        >
                            <Plus size={18} />
                            Buat Pre Order
                        </Button>
                    </div>

                    <DaftarPreOrderTable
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
                title={poEdit ? `Edit Pre Order ${poEdit.noPo}` : "Buat Pre Order"}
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
