'use client';

import { Button } from "@/src/components/ui/Button";
import { useToast } from "@/src/context/ToastContext";
import { buatOrderBelanja } from "@/src/features/penjualan/action";
import { useBelanjaStore } from "@/src/store/useBelanjaStore";
import { DaftarItem } from "@/src/types/menu";
import { CheckCircle2, Minus, Plus, Send, ShoppingCart, Trash2 } from "lucide-react";
import { useRef, useState } from "react";

interface FormKeranjangProps {
    dataItem: DaftarItem[];
    onClose: () => void;
    pesanTutup?: string | null;
}

export default function FormKeranjang({ dataItem, onClose, pesanTutup }: FormKeranjangProps) {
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
                <span className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 text-primary">
                    <CheckCircle2 size={34} />
                </span>
                <p className="text-lg font-bold">Order Terkirim</p>
                <p className="text-sm text-base-content/60">
                    No. Order: <span className="font-semibold text-base-content">{orderTerkirim}</span>
                </p>
                <p className="text-sm text-base-content/60">
                    Kasir akan menyiapkan barang Anda. Silakan konfirmasi ke kasir saat mengambil barang.
                </p>
                <Button type="button" variant="primary" className="mt-2 h-11 w-full rounded-xl" onClick={onClose}>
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

    const totalQty = listBarang.reduce((sum, item) => sum + item.jumlah, 0);

    return (
        <div className="flex flex-col gap-4">
            <div className="overflow-hidden rounded-xl border border-base-300">
                <div className="flex items-center justify-between bg-base-200 px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wide text-base-content/60">
                    <span>Barang</span>
                    <span className="whitespace-nowrap">{listBarang.length} jenis · {totalQty} qty</span>
                </div>
                <div className="divide-y divide-base-200">
                    {listBarang.map((item) => {
                        const stok = getStok(item.kodeItem);

                        return (
                            <div key={item.kodeItem} className="flex items-center gap-3 px-4 py-3 text-sm">
                                <div className="min-w-0 flex-1">
                                    <div className="line-clamp-2 font-medium">{item.namaItem}</div>
                                    <div className="text-xs text-base-content/50">
                                        Rp {Number(item.harga).toLocaleString("id-ID")} / {item.satuan}
                                    </div>
                                    <div className="text-xs font-semibold">
                                        Rp {(Number(item.harga) * item.jumlah).toLocaleString("id-ID")}
                                    </div>
                                </div>

                                <div className="flex shrink-0 items-center gap-0.5 rounded-full bg-base-200 p-0.5">
                                    <button
                                        type="button"
                                        aria-label="Kurangi"
                                        className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full hover:bg-base-100 disabled:opacity-40"
                                        disabled={item.jumlah <= 1}
                                        onClick={() => updateQtyBarang(item.kodeItem, item.jumlah - 1)}
                                    >
                                        <Minus size={14} />
                                    </button>
                                    <span className="w-8 text-center text-sm font-semibold">{item.jumlah}</span>
                                    <button
                                        type="button"
                                        aria-label="Tambah"
                                        className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full hover:bg-base-100 disabled:opacity-40"
                                        disabled={item.jumlah >= stok}
                                        onClick={() => updateQtyBarang(item.kodeItem, item.jumlah + 1)}
                                    >
                                        <Plus size={14} />
                                    </button>
                                </div>

                                <button
                                    type="button"
                                    aria-label="Hapus"
                                    className="shrink-0 cursor-pointer rounded-full p-1.5 text-base-content/50 hover:bg-base-200 hover:text-error"
                                    onClick={() => removeBarang(item.kodeItem)}
                                >
                                    <Trash2 size={18} />
                                </button>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* total + tombol order menempel di bawah popup */}
            <div className="sticky -bottom-5 -mx-5 -mb-5 space-y-3 border-t border-base-300 bg-base-100 px-5 py-4">
                <div className="flex items-center justify-between gap-3 rounded-xl bg-linear-to-br from-primary to-blue-400 px-4 py-3 text-primary-content shadow-md shadow-primary/25">
                    <span className="text-xs font-semibold uppercase tracking-wider opacity-80">Total Belanja</span>
                    <span className="break-words text-right text-xl font-black tracking-tight">Rp {total.toLocaleString("id-ID")}</span>
                </div>
                {pesanTutup && <p className="text-center text-xs font-medium text-base-content/70">{pesanTutup}</p>}
                <Button
                    type="button"
                    variant="primary"
                    className="h-11 w-full gap-2 rounded-xl"
                    isLoading={isPending}
                    disabled={!!pesanTutup}
                    onClick={handleOrder}
                >
                    <Send size={16} /> Order Sekarang
                </Button>
            </div>
        </div>
    );
}
