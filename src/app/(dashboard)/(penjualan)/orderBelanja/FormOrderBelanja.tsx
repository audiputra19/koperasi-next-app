'use client';

import { Button } from "@/src/components/ui/Button";
import { useToast } from "@/src/context/ToastContext";
import { accOrderBelanja, batalOrderBelanja } from "@/src/features/penjualan/action";
import { OrderBelanja } from "@/src/types/belanja";
import moment from "moment-timezone";
import { useRef, useState } from "react";

interface FormOrderBelanjaProps {
    order: OrderBelanja;
    onSuccess: () => void;
}

const labelStatus: Record<string, string> = {
    menunggu: "Menunggu",
    selesai: "Selesai",
    batal: "Dibatalkan",
};

export default function FormOrderBelanja({ order, onSuccess }: FormOrderBelanjaProps) {
    const [metode, setMetode] = useState("2");
    const [proses, setProses] = useState<"acc" | "batal" | null>(null);
    const prosesRef = useRef(false);
    const { showToast } = useToast();
    const bisaDiproses = order.status === "menunggu";

    const jalankan = async (jenis: "acc" | "batal") => {
        if (prosesRef.current) return;

        if (jenis === "batal" && !window.confirm(`Batalkan order No. ${order.idOrder} atas nama ${order.namaPelanggan}?`)) {
            return;
        }

        prosesRef.current = true;
        setProses(jenis);

        try {
            const result = jenis === "acc"
                ? await accOrderBelanja(order.idOrder, Number(metode))
                : await batalOrderBelanja(order.idOrder);

            if (result.error) {
                showToast(result.error, "error");
                return;
            }

            showToast(result.success || "Berhasil.", "success");
            onSuccess();
        } finally {
            prosesRef.current = false;
            setProses(null);
        }
    };

    return (
        <div className="flex flex-col gap-4 text-sm">
            <div className="p-4 border border-base-300 rounded-lg space-y-2">
                <div className="flex justify-between">
                    <span className="text-gray-500">Pelanggan:</span>
                    <span className="font-medium ml-5 text-right">
                        {order.namaPelanggan} ({order.kdPelanggan})
                    </span>
                </div>
                <div className="flex justify-between">
                    <span className="text-gray-500">Tanggal Order:</span>
                    <span className="font-medium ml-5">
                        {moment(order.tanggal).tz("Asia/Jakarta").format("YYYY-MM-DD HH:mm:ss")}
                    </span>
                </div>
                <div className="flex justify-between">
                    <span className="text-gray-500">Status:</span>
                    <span className="font-medium ml-5">{labelStatus[order.status] ?? order.status}</span>
                </div>
                {order.idTransaksi && (
                    <div className="flex justify-between">
                        <span className="text-gray-500">No. Transaksi:</span>
                        <span className="font-medium ml-5">{order.idTransaksi}</span>
                    </div>
                )}
                {!bisaDiproses && order.userProses && (
                    <div className="flex justify-between">
                        <span className="text-gray-500">Diproses:</span>
                        <span className="font-medium ml-5 text-right">
                            {order.userProses}
                            {order.tanggalProses && ` · ${moment(order.tanggalProses).tz("Asia/Jakarta").format("YYYY-MM-DD HH:mm:ss")}`}
                        </span>
                    </div>
                )}
            </div>

            <div className="overflow-x-auto">
                <table className="table table-sm">
                    <thead>
                        <tr>
                            <th>Barang</th>
                            <th className="text-center">Qty</th>
                            <th className="text-right">Harga</th>
                            <th className="text-right">Subtotal</th>
                        </tr>
                    </thead>
                    <tbody>
                        {order.items.map((item) => (
                            <tr key={item.kodeItem}>
                                <td>{item.namaItem}</td>
                                <td className="text-center">{item.jumlah} {item.satuan}</td>
                                <td className="text-right">{item.harga.toLocaleString("id-ID")}</td>
                                <td className="text-right">{(item.harga * item.jumlah).toLocaleString("id-ID")}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            <div className="flex justify-between border-t border-base-300 pt-3 font-bold">
                <span>Total Tagihan:</span>
                <span className="text-blue-600 text-base">Rp {order.total.toLocaleString("id-ID")}</span>
            </div>

            {bisaDiproses && (
                <>
                    <div className="flex flex-col gap-1">
                        <label className="text-sm font-medium text-gray-500">Metode Pembayaran</label>
                        <select
                            value={metode}
                            onChange={(e) => setMetode(e.target.value)}
                            className="border border-base-300 p-2.5 rounded-lg w-full bg-base-100 text-sm outline-none focus:ring-2 focus:ring-blue-300"
                            disabled={!!proses}
                        >
                            <option value="1">Tunai (Cash)</option>
                            <option value="2">Kredit</option>
                            <option value="3">QRIS / E-Wallet</option>
                        </select>
                    </div>

                    <div className="flex gap-3">
                        <Button
                            variant="ghost"
                            className="w-full text-error"
                            isLoading={proses === "batal"}
                            disabled={!!proses}
                            onClick={() => jalankan("batal")}
                        >
                            Batalkan Order
                        </Button>
                        <Button
                            variant="primary"
                            className="w-full"
                            isLoading={proses === "acc"}
                            disabled={!!proses}
                            onClick={() => jalankan("acc")}
                        >
                            Acc &amp; Simpan Penjualan
                        </Button>
                    </div>
                </>
            )}
        </div>
    );
}
