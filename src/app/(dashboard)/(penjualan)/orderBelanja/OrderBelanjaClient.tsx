'use client';

import { ShoppingBag } from "lucide-react";

import DaftarOrderTable from "@/src/components/penjualan/DaftarOrderTable";
import Modal from "@/src/components/ui/Modal";
import { OrderBelanja } from "@/src/types/belanja";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import FormOrderBelanja from "./FormOrderBelanja";

interface OrderBelanjaClientProps {
    dataAwal: OrderBelanja[];
    status: string;
    tglDari: string;
    tglSampai: string;
}

export default function OrderBelanjaClient({ dataAwal, status, tglDari, tglSampai }: OrderBelanjaClientProps) {
    const router = useRouter();
    const [orderDipilih, setOrderDipilih] = useState<OrderBelanja | null>(null);

    // order baru dari pelanggan muncul sendiri tanpa reload (tidak saat popup terbuka)
    useEffect(() => {
        if (status !== "menunggu" || orderDipilih) return;

        const interval = setInterval(() => router.refresh(), 20000);
        return () => clearInterval(interval);
    }, [status, orderDipilih, router]);

    return (
        <div className="flex flex-col gap-3 w-full max-w-[1440px]">
            <DaftarOrderTable
                dataAwal={dataAwal}
                status={status}
                tglDari={tglDari}
                tglSampai={tglSampai}
                onPilih={setOrderDipilih}
            />

            <Modal
                isOpen={!!orderDipilih}
                onClose={() => setOrderDipilih(null)}
                title={orderDipilih ? `Order ${orderDipilih.noOrder}` : "Order"}
                subtitle="Order belanja anggota"
                icon={<ShoppingBag size={20} />}
                className="max-w-[650px]"
            >
                {orderDipilih && (
                    <FormOrderBelanja
                        order={orderDipilih}
                        onSuccess={() => {
                            setOrderDipilih(null);
                            router.refresh();
                        }}
                    />
                )}
            </Modal>
        </div>
    );
}
