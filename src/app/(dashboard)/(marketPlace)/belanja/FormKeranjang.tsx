'use client';

import { Button } from "@/src/components/ui/Button";
import { useToast } from "@/src/context/ToastContext";
import { buatQrBelanja, cekStatusBelanja } from "@/src/features/penjualan/action";
import { useBelanjaStore } from "@/src/store/useBelanjaStore";
import { DaftarItem } from "@/src/types/menu";
import { CheckCircle2, Minus, Plus, ShoppingCart, Trash2 } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { useEffect, useState, useTransition } from "react";

interface FormKeranjangProps {
    dataItem: DaftarItem[];
    onClose: () => void;
}

export default function FormKeranjang({ dataItem, onClose }: FormKeranjangProps) {
    const { listBarang, total, qrToken, updateQtyBarang, removeBarang, setQrToken, resetBelanja } = useBelanjaStore();
    const [isPending, startTransition] = useTransition();
    const [status, setStatus] = useState<"menunggu" | "kadaluarsa">("menunggu");
    const [transaksiLunas, setTransaksiLunas] = useState<string | null>(null);
    const { showToast } = useToast();

    const getStok = (kodeItem: string) =>
        Number(dataItem.find((item) => item.kode === kodeItem)?.stok ?? 0);

    // cek tiap 4 detik apakah QR sudah di-scan kasir
    useEffect(() => {
        if (!qrToken) return;

        let aktif = true;

        const cekStatus = async () => {
            const result = await cekStatusBelanja(qrToken);
            if (!aktif) return;

            if (result.status === "lunas") {
                setTransaksiLunas(result.idTransaksi ?? "-");
                resetBelanja();
                showToast("Pembayaran berhasil, belanja sudah tercatat.", "success");
            } else if (result.status === "kadaluarsa" || result.error) {
                setStatus("kadaluarsa");
            } else {
                setStatus("menunggu");
            }
        };

        cekStatus();
        const interval = setInterval(cekStatus, 4000);

        return () => {
            aktif = false;
            clearInterval(interval);
        };
    }, [qrToken, resetBelanja, showToast]);

    const handleBayar = () => {
        const kurangStok = listBarang.find((item) => item.jumlah > getStok(item.kodeItem));
        if (kurangStok) {
            showToast(`Stok "${kurangStok.namaItem}" tidak mencukupi!`, "error");
            return;
        }

        startTransition(async () => {
            const result = await buatQrBelanja(
                listBarang.map((item) => ({ kodeItem: item.kodeItem, jumlah: item.jumlah }))
            );

            if (result.error || !result.token) {
                showToast(result.error || "Gagal membuat QR code.", "error");
                return;
            }

            setStatus("menunggu");
            setQrToken(result.token);
        });
    };

    if (transaksiLunas) {
        return (
            <div className="flex flex-col items-center gap-3 py-6 text-center">
                <CheckCircle2 size={56} className="text-success" />
                <p className="text-lg font-bold">Pembayaran Berhasil</p>
                <p className="text-sm text-base-content/60">
                    No. Transaksi: <span className="font-semibold text-base-content">{transaksiLunas}</span>
                </p>
                <Button variant="primary" className="w-full mt-2" onClick={onClose}>
                    Selesai
                </Button>
            </div>
        );
    }

    if (qrToken) {
        return (
            <div className="flex flex-col items-center gap-4 text-center">
                {status === "kadaluarsa" ? (
                    <p className="text-sm text-error">QR code sudah kadaluarsa, silakan buat QR baru.</p>
                ) : (
                    <p className="text-sm text-base-content/60">
                        Tunjukkan QR code ini ke kasir untuk menyelesaikan pembayaran.
                    </p>
                )}

                <div className="rounded-lg bg-white p-4">
                    <QRCodeSVG value={qrToken} size={240} />
                </div>

                <div className="w-full flex justify-between border-t border-base-300 pt-3 text-sm font-bold">
                    <span>Total Belanja:</span>
                    <span className="text-primary">Rp {total.toLocaleString("id-ID")}</span>
                </div>

                {status === "menunggu" && (
                    <p className="flex items-center gap-2 text-xs text-base-content/60">
                        <span className="loading loading-spinner loading-xs" />
                        Menunggu kasir scan QR code...
                    </p>
                )}

                <div className="flex w-full gap-3">
                    <Button variant="ghost" className="w-full" onClick={() => setQrToken(null)}>
                        Kembali ke Keranjang
                    </Button>
                    {status === "kadaluarsa" && (
                        <Button variant="primary" className="w-full" isLoading={isPending} onClick={handleBayar}>
                            Buat QR Baru
                        </Button>
                    )}
                </div>
            </div>
        );
    }

    if (listBarang.length === 0) {
        return (
            <div className="flex flex-col items-center gap-2 py-8 text-base-content/50">
                <ShoppingCart size={40} />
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

                            <div className="flex items-center gap-1">
                                <button
                                    className="p-1.5 rounded cursor-pointer hover:bg-base-300 disabled:opacity-40"
                                    disabled={item.jumlah <= 1}
                                    onClick={() => updateQtyBarang(item.kodeItem, item.jumlah - 1)}
                                >
                                    <Minus size={16} />
                                </button>
                                <span className="w-8 text-center font-semibold">{item.jumlah}</span>
                                <button
                                    className="p-1.5 rounded cursor-pointer hover:bg-base-300 disabled:opacity-40"
                                    disabled={item.jumlah >= stok}
                                    onClick={() => updateQtyBarang(item.kodeItem, item.jumlah + 1)}
                                >
                                    <Plus size={16} />
                                </button>
                            </div>

                            <button
                                className="p-1.5 rounded cursor-pointer hover:bg-base-300"
                                onClick={() => removeBarang(item.kodeItem)}
                            >
                                <Trash2 size={18} />
                            </button>
                        </div>
                    );
                })}
            </div>

            <div className="flex justify-between border-t border-base-300 pt-3 text-sm font-bold">
                <span>Total Belanja:</span>
                <span className="text-primary text-base">Rp {total.toLocaleString("id-ID")}</span>
            </div>

            <Button
                variant="primary"
                className="w-full"
                isLoading={isPending}
                onClick={handleBayar}
            >
                Bayar
            </Button>
        </div>
    );
}
