'use client';

import { Button } from "@/src/components/ui/Button";
import { useToast } from "@/src/context/ToastContext";
import { buatOrderBelanja } from "@/src/features/penjualan/action";
import { useBelanjaStore } from "@/src/store/useBelanjaStore";
import { DaftarItem } from "@/src/types/menu";
import { CheckCircle2, Minus, Plus, ShoppingCart, Trash2 } from "lucide-react";
import { useRef, useState } from "react";

interface FormKeranjangProps {
    dataItem: DaftarItem[];
    onClose: () => void;
}

export default function FormKeranjang({ dataItem, onClose }: FormKeranjangProps) {
    const { listBarang, total, updateQtyBarang, removeBarang, resetBelanja } = useBelanjaStore();
    const [isPending, setIsPending] = useState(false);
    const prosesRef = useRef(false);
    const [orderTerkirim, setOrderTerkirim] = useState<string | null>(null);
    const { showToast } = useToast();

    const getStok = (kodeItem: string) =>
        Number(dataItem.find((item) => item.kode === kodeItem)?.stok ?? 0);

    const handleOrder = async () => {
        if (prosesRef.current) return;

        const kurangStok = listBarang.find((item) => item.jumlah > getStok(item.kodeItem));
        if (kurangStok) {
            showToast(`Stok "${kurangStok.namaItem}" tidak mencukupi!`, "error");
            return;
        }

        prosesRef.current = true;
        setIsPending(true);

        try {
            const result = await buatOrderBelanja(
                listBarang.map((item) => ({ kodeItem: item.kodeItem, jumlah: item.jumlah }))
            );

            if (result.error || !result.noOrder) {
                showToast(result.error || "Gagal mengirim order.", "error");
                return;
            }

            resetBelanja();
            setOrderTerkirim(result.noOrder);
            showToast("Order berhasil dikirim ke kasir.", "success");
        } finally {
            prosesRef.current = false;
            setIsPending(false);
        }
    };

    if (orderTerkirim) {
        return (
            <div className="flex flex-col items-center gap-3 py-6 text-center">
                <CheckCircle2 size={56} className="text-success" />
                <p className="text-lg font-bold">Order Terkirim</p>
                <p className="text-sm text-base-content/60">
                    No. Order: <span className="font-semibold text-base-content">{orderTerkirim}</span>
                </p>
                <p className="text-sm text-base-content/60">
                    Kasir akan menyiapkan barang Anda. Silakan konfirmasi ke kasir saat mengambil barang.
                </p>
                <Button variant="primary" className="w-full mt-2" onClick={onClose}>
                    Selesai
                </Button>
            </div>
        );
    }

    if (listBarang.length === 0) {
        return (
            <div className="flex flex-col items-center gap-2 py-8 text-base-content/50">
                <span className="flex h-16 w-16 items-center justify-center rounded-full bg-base-200">
                    <ShoppingCart size={30} />
                </span>
                <p className="text-sm">Keranjang masih kosong</p>
            </div>
        );
    }

    return (
        <div className="flex flex-col gap-4">
            <div className="flex flex-col divide-y divide-base-300">
                {listBarang.map((item) => {
                    const stok = getStok(item.kodeItem);

                    return (
                        <div key={item.kodeItem} className="flex items-center gap-3 py-3 text-sm">
                            <div className="flex-1 min-w-0">
                                <div className="font-medium line-clamp-2">{item.namaItem}</div>
                                <div className="text-xs text-base-content/50">
                                    Rp {Number(item.harga).toLocaleString("id-ID")} / {item.satuan}
                                </div>
                            </div>

                            <div className="flex items-center gap-1 rounded-full bg-base-200 p-0.5">
                                <button
                                    className="p-1.5 rounded-full cursor-pointer hover:bg-base-100 disabled:opacity-40"
                                    disabled={item.jumlah <= 1}
                                    onClick={() => updateQtyBarang(item.kodeItem, item.jumlah - 1)}
                                >
                                    <Minus size={16} />
                                </button>
                                <span className="w-8 text-center font-semibold">{item.jumlah}</span>
                                <button
                                    className="p-1.5 rounded-full cursor-pointer hover:bg-base-100 disabled:opacity-40"
                                    disabled={item.jumlah >= stok}
                                    onClick={() => updateQtyBarang(item.kodeItem, item.jumlah + 1)}
                                >
                                    <Plus size={16} />
                                </button>
                            </div>

                            <button
                                className="p-1.5 rounded-full cursor-pointer text-base-content/50 hover:bg-base-200 hover:text-error"
                                onClick={() => removeBarang(item.kodeItem)}
                            >
                                <Trash2 size={18} />
                            </button>
                        </div>
                    );
                })}
            </div>

            <div className="flex items-center justify-between rounded-xl bg-base-200 px-4 py-3 text-sm font-bold">
                <span>Total Belanja:</span>
                <span className="text-primary text-base">Rp {total.toLocaleString("id-ID")}</span>
            </div>

            <Button
                variant="primary"
                className="w-full"
                isLoading={isPending}
                onClick={handleOrder}
            >
                Order
            </Button>
        </div>
    );
}
