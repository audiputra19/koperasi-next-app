'use client';

import { labelStatusPesanan, warnaStatusPesanan } from "@/src/components/penjualan/DaftarPesananPreOrderTable";
import { cn } from "@/src/lib/cn";
import { PesananPreOrder, PreOrder } from "@/src/types/belanja";
import { ClipboardList, PackageOpen } from "lucide-react";
import moment from "moment-timezone";
import KartuPreOrder from "./KartuPreOrder";

interface PreOrderAnggotaClientProps {
    daftarPreOrder: PreOrder[];
    pesananSaya: PesananPreOrder[];
}

export default function PreOrderAnggotaClient({ daftarPreOrder, pesananSaya }: PreOrderAnggotaClientProps) {
    return (
        <div className="w-full max-w-[1000px] flex flex-col gap-6 pb-24">
            <div className="flex flex-col gap-1">
                <h1 className="text-xl font-bold">Pre Order</h1>
                <p className="text-sm text-base-content/60">
                    Pesan barang lebih dulu selama periode berlangsung, lalu ambil & bayar di kasir.
                </p>
            </div>

            {daftarPreOrder.length === 0 ? (
                <div className="mt-6 flex flex-col items-center gap-2 text-base-content/50">
                    <PackageOpen size={40} />
                    <p className="text-sm">Belum ada pre order yang sedang berlangsung</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
                    {daftarPreOrder.map((po) => {
                        const pesananAktif = pesananSaya.find((p) => p.idPo === po.idPo && p.status === "menunggu") ?? null;
                        const sudahDiambil: Record<string, number> = {};
                        pesananSaya
                            .filter((p) => p.idPo === po.idPo && p.status === "selesai")
                            .forEach((p) => p.items.forEach((d) => {
                                sudahDiambil[d.kodeItem] = (sudahDiambil[d.kodeItem] ?? 0) + d.jumlah;
                            }));

                        return (
                            <KartuPreOrder
                                // isi form diulang dari data terbaru setelah pesanan disimpan/dibatalkan
                                key={`${po.idPo}-${pesananAktif?.idPesanan ?? 0}-${pesananAktif?.tanggalUbah ?? ""}`}
                                po={po}
                                pesananAktif={pesananAktif}
                                sudahDiambil={sudahDiambil}
                            />
                        );
                    })}
                </div>
            )}

            <div className="flex flex-col gap-3">
                <h2 className="text-base font-bold flex items-center gap-2">
                    <ClipboardList size={20} /> Pesanan Saya
                </h2>

                {pesananSaya.length === 0 ? (
                    <p className="text-sm text-base-content/50">Belum ada pesanan pre order.</p>
                ) : (
                    <div className="flex flex-col gap-3">
                        {pesananSaya.map((p) => (
                            <div key={p.idPesanan} className="rounded-2xl border border-base-300 bg-base-100 p-4 text-sm flex flex-col gap-2">
                                <div className="flex flex-wrap items-start justify-between gap-2">
                                    <div>
                                        <div className="font-semibold">{p.noPesanan}</div>
                                        <div className="text-xs text-base-content/60">
                                            {p.judulPo} · {moment(p.tanggalUbah ?? p.tanggal).tz("Asia/Jakarta").format("DD/MM/YYYY HH:mm")}
                                        </div>
                                    </div>
                                    <span className={cn("badge badge-sm", warnaStatusPesanan[p.status])}>
                                        {labelStatusPesanan[p.status] ?? p.status}
                                    </span>
                                </div>
                                <ul className="text-xs text-base-content/70 list-disc pl-4">
                                    {p.items.map((item) => (
                                        <li key={item.kodeItem}>
                                            {item.namaItem} — {item.jumlah} {item.satuan} × Rp {item.harga.toLocaleString("id-ID")}
                                        </li>
                                    ))}
                                </ul>
                                <div className="flex flex-wrap justify-between gap-2 text-xs">
                                    <span className="text-base-content/60">
                                        {p.status === "selesai" && p.idTransaksi
                                            ? `No. Transaksi ${p.idTransaksi}`
                                            : p.status === "menunggu"
                                                ? "Perkiraan, harga final saat barang diambil"
                                                : ""}
                                    </span>
                                    <span className="font-bold text-sm">Rp {p.total.toLocaleString("id-ID")}</span>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
