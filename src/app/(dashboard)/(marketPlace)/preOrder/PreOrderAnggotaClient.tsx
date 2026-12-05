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
    tanpaJudul?: boolean; // admin/kasir: judul sudah ada di kartu tab
}

export default function PreOrderAnggotaClient({ daftarPreOrder, pesananSaya, tanpaJudul }: PreOrderAnggotaClientProps) {
    return (
        <div className="w-full max-w-[1440px] flex flex-col gap-6 pb-24">
            {!tanpaJudul && (
                <div className="overflow-hidden rounded-2xl border border-base-300 bg-base-100 shadow-sm">
                    <div className="h-1.5 bg-linear-to-r from-primary to-blue-400" />
                    <div className="flex items-center gap-4 p-4 sm:p-5">
                        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-primary to-blue-400 text-primary-content shadow-md shadow-primary/25">
                            <ClipboardList size={24} />
                        </span>
                        <div className="min-w-0">
                            <h1 className="text-xl font-bold">Pre Order</h1>
                            <p className="text-sm text-base-content/60">
                                Pesan barang lebih dulu selama periode berlangsung, lalu ambil & bayar di kasir.
                            </p>
                        </div>
                    </div>
                </div>
            )}

            {daftarPreOrder.length === 0 ? (
                <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-base-300 bg-base-100 py-12 text-base-content/50">
                    <span className="flex h-16 w-16 items-center justify-center rounded-full bg-base-200">
                        <PackageOpen size={30} className="text-primary/70" />
                    </span>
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
                    <span className="h-5 w-1 rounded-full bg-linear-to-b from-primary to-blue-400" />
                    Pesanan Saya
                </h2>

                {pesananSaya.length === 0 ? (
                    <p className="rounded-2xl border border-dashed border-base-300 bg-base-100 py-8 text-center text-sm text-base-content/50">Belum ada pesanan pre order.</p>
                ) : (
                    <div className="flex flex-col gap-3">
                        {pesananSaya.map((p) => (
                            <div key={p.idPesanan} className="[content-visibility:auto] [contain-intrinsic-size:auto_180px] rounded-2xl border border-base-300 bg-base-100 p-4 text-sm flex flex-col gap-3 shadow-sm">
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
                                <ul className="text-xs text-base-content/70 list-disc rounded-xl bg-base-200 py-2 pr-3 pl-7">
                                    {p.items.map((item) => (
                                        <li key={item.kodeItem}>
                                            {item.namaItem} — {item.jumlah} {item.satuan} × Rp {item.harga.toLocaleString("id-ID")}
                                        </li>
                                    ))}
                                </ul>
                                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                                    <span className="text-base-content/60">
                                        {p.status === "selesai" && p.idTransaksi
                                            ? `No. Transaksi ${p.idTransaksi}`
                                            : p.status === "menunggu"
                                                ? "Perkiraan, harga final saat barang diambil"
                                                : ""}
                                    </span>
                                    <span className="font-bold text-sm text-primary">Rp {p.total.toLocaleString("id-ID")}</span>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
