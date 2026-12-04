'use client';

import { labelStatusPesanan } from "@/src/components/penjualan/DaftarPesananPreOrderTable";
import { Button } from "@/src/components/ui/Button";
import { useToast } from "@/src/context/ToastContext";
import { batalPesananPreOrder, prosesPesananPreOrder } from "@/src/features/penjualan/action";
import { PesananPreOrder } from "@/src/types/belanja";
import moment from "moment-timezone";
import { useRef, useState } from "react";

interface FormPesananPreOrderProps {
    pesanan: PesananPreOrder;
    onSuccess: () => void;
}

// kasir/admin: proses pesanan pre order jadi penjualan (saat barang sudah datang) atau batalkan
export default function FormPesananPreOrder({ pesanan, onSuccess }: FormPesananPreOrderProps) {
    const [metode, setMetode] = useState("2");
    const [proses, setProses] = useState<"proses" | "batal" | null>(null);
    const prosesRef = useRef(false);
    const { showToast } = useToast();
    const bisaDiproses = pesanan.status === "menunggu";

    const jalankan = async (jenis: "proses" | "batal") => {
        if (prosesRef.current) return;

        if (jenis === "batal" && !window.confirm(`Batalkan pesanan ${pesanan.noPesanan} atas nama ${pesanan.namaPelanggan}?`)) {
            return;
        }

        prosesRef.current = true;
        setProses(jenis);

        try {
            const result = jenis === "proses"
                ? await prosesPesananPreOrder(pesanan.idPesanan, Number(metode))
                : await batalPesananPreOrder(pesanan.idPesanan);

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
                        {pesanan.namaPelanggan} ({pesanan.kdPelanggan})
                    </span>
                </div>
                <div className="flex justify-between">
                    <span className="text-gray-500">Pre Order:</span>
                    <span className="font-medium ml-5 text-right">{pesanan.judulPo} ({pesanan.noPo})</span>
                </div>
                <div className="flex justify-between">
                    <span className="text-gray-500">Tanggal Pesan:</span>
                    <span className="font-medium ml-5 text-right">
                        {moment(pesanan.tanggal).tz("Asia/Jakarta").format("YYYY-MM-DD HH:mm:ss")}
                        {pesanan.tanggalUbah && ` (diubah ${moment(pesanan.tanggalUbah).tz("Asia/Jakarta").format("YYYY-MM-DD HH:mm")})`}
                    </span>
                </div>
                <div className="flex justify-between">
                    <span className="text-gray-500">Diinput Oleh:</span>
                    <span className="font-medium ml-5 text-right">{pesanan.userInput ?? "Anggota sendiri"}</span>
                </div>
                <div className="flex justify-between">
                    <span className="text-gray-500">Status:</span>
                    <span className="font-medium ml-5">{labelStatusPesanan[pesanan.status] ?? pesanan.status}</span>
                </div>
                {pesanan.catatan && (
                    <div className="flex justify-between">
                        <span className="text-gray-500">Catatan:</span>
                        <span className="font-medium ml-5 text-right">{pesanan.catatan}</span>
                    </div>
                )}
                {pesanan.idTransaksi && (
                    <div className="flex justify-between">
                        <span className="text-gray-500">No. Transaksi:</span>
                        <span className="font-medium ml-5">{pesanan.idTransaksi}</span>
                    </div>
                )}
                {!bisaDiproses && pesanan.userProses && (
                    <div className="flex justify-between">
                        <span className="text-gray-500">Diproses:</span>
                        <span className="font-medium ml-5 text-right">
                            {pesanan.userProses}
                            {pesanan.tanggalProses && ` · ${moment(pesanan.tanggalProses).tz("Asia/Jakarta").format("YYYY-MM-DD HH:mm:ss")}`}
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
                        {pesanan.items.map((item) => (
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
                <span className="text-blue-600 text-base">Rp {pesanan.total.toLocaleString("id-ID")}</span>
            </div>

            {bisaDiproses && (
                <>
                    <p className="text-xs text-base-content/60">
                        Proses saat anggota mengambil barang. Harga memakai harga jual terbaru; stok, limit belanja dan izin kredit dicek saat diproses.
                    </p>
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
                            Batalkan Pesanan
                        </Button>
                        <Button
                            variant="primary"
                            className="w-full"
                            isLoading={proses === "proses"}
                            disabled={!!proses}
                            onClick={() => jalankan("proses")}
                        >
                            Proses &amp; Simpan Penjualan
                        </Button>
                    </div>
                </>
            )}
        </div>
    );
}
