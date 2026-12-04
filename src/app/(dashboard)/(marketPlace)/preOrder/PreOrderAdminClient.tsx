'use client';

import DaftarPreOrderTable from "@/src/components/penjualan/DaftarPreOrderTable";
import { Button } from "@/src/components/ui/Button";
import Modal from "@/src/components/ui/Modal";
import { DaftarItem } from "@/src/types/menu";
import { PesananPreOrder, PreOrder } from "@/src/types/belanja";
import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import DetailPreOrder from "./DetailPreOrder";
import FormPreOrder from "./FormPreOrder";

interface PreOrderAdminClientProps {
    daftarPreOrder: PreOrder[];
    daftarItem: DaftarItem[];
    preOrderDipilih: PreOrder | null;
    daftarPesanan: PesananPreOrder[];
}

export default function PreOrderAdminClient({ daftarPreOrder, daftarItem, preOrderDipilih, daftarPesanan }: PreOrderAdminClientProps) {
    const router = useRouter();
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [poEdit, setPoEdit] = useState<PreOrder | null>(null);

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
            {preOrderDipilih ? (
                <DetailPreOrder
                    po={preOrderDipilih}
                    daftarPesanan={daftarPesanan}
                    daftarItem={daftarItem}
                    onEdit={() => bukaForm(preOrderDipilih)}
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
                        dataAwal={daftarPreOrder}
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
