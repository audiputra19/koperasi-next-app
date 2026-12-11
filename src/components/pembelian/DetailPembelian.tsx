'use client';

import { useToast } from "@/src/context/ToastContext";
import { PembelianService } from "@/src/features/pembelian/pembelian.service";
import { DaftarPembelian, DaftarPembelianDetail } from "@/src/types/pembelian";
import moment from "moment-timezone";
import { useEffect, useState } from "react";

const NAMA_METODE: Record<number, string> = { 1: "Tunai", 2: "Transfer" };

interface DetailPembelianProps {
    data: DaftarPembelian;
}

// isi popup "Lihat" di Daftar Pembelian: hanya membaca, tanpa aksi
export default function DetailPembelian({ data }: DetailPembelianProps) {
    const { showToast } = useToast();
    const [detail, setDetail] = useState<DaftarPembelianDetail[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    const formatAngka = (value: number) => new Intl.NumberFormat("id-ID").format(value);
    const formatExp = (value?: string) => {
        if (!value) return "-";
        const tgl = moment(value).tz("Asia/Jakarta");
        return tgl.isValid() && tgl.year() > 1970 ? tgl.format("DD/MM/YYYY") : "-";
    };

    useEffect(() => {
        let batal = false;
        PembelianService.getDaftarPembelianDetail(data.idTransaksi)
            .then((res) => { if (!batal) setDetail(Array.isArray(res) ? res : []); })
            .catch(() => { if (!batal) showToast("Gagal mengambil detail pembelian.", "error"); })
            .finally(() => { if (!batal) setIsLoading(false); });
        return () => { batal = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [data.idTransaksi]);

    const totalQty = detail.reduce((s, d) => s + Number(d.jumlah || 0), 0);

    const info = [
        { label: "Supplier", nilai: `${data.namaSupplier} (${data.kdSupplier})` },
        { label: "Tanggal", nilai: moment(data.tanggal).tz("Asia/Jakarta").format("DD/MM/YYYY HH:mm") },
        { label: "Metode", nilai: NAMA_METODE[Number(data.metode)] ?? "-" },
        { label: "User Buat", nilai: data.userBuat || "-" },
        { label: "User Ubah", nilai: data.userUbah || "-" },
    ];

    return (
        <div className="flex flex-col gap-4">
            <div className="grid grid-cols-2 gap-x-4 gap-y-2.5 rounded-xl bg-base-200/60 p-3.5 text-sm">
                {info.map((i, idx) => (
                    <div key={i.label} className={idx === 0 ? "col-span-2 min-w-0" : "min-w-0"}>
                        <p className="text-[11px] uppercase tracking-wider text-base-content/50">{i.label}</p>
                        <p className="truncate font-medium" title={i.nilai}>{i.nilai}</p>
                    </div>
                ))}
            </div>

            <div className="overflow-x-auto rounded-xl border border-base-300">
                <table className="table table-sm w-full">
                    <thead>
                        <tr className="bg-base-200 text-[11px] uppercase tracking-wide text-base-content/60">
                            <th className="whitespace-nowrap bg-base-200">Barang</th>
                            <th className="whitespace-nowrap bg-base-200 text-right">Qty</th>
                            <th className="hidden whitespace-nowrap bg-base-200 text-right sm:table-cell">Harga Beli</th>
                            <th className="hidden whitespace-nowrap bg-base-200 text-center sm:table-cell">Exp</th>
                            <th className="whitespace-nowrap bg-base-200 text-right">Subtotal</th>
                        </tr>
                    </thead>
                    <tbody>
                        {isLoading ? (
                            <tr>
                                <td colSpan={5} className="py-10 text-center text-sm text-base-content/50">
                                    <span className="loading loading-spinner loading-sm" />
                                </td>
                            </tr>
                        ) : detail.length === 0 ? (
                            <tr>
                                <td colSpan={5} className="py-10 text-center text-sm text-base-content/50">
                                    Tidak ada barang
                                </td>
                            </tr>
                        ) : (
                            detail.map((d, idx) => (
                                <tr key={`${d.kodeItem}-${idx}`} className="border-base-200 hover:bg-primary/5">
                                    <td className="[overflow-wrap:anywhere] sm:min-w-[160px]">
                                        <p className="font-medium">{d.namaItem}</p>
                                        <p className="text-xs text-base-content/50">{d.barcode || d.kodeItem}</p>
                                        {formatExp(d.expiredDate) !== "-" && <p className="text-xs text-base-content/50 sm:hidden">Exp {formatExp(d.expiredDate)}</p>}
                                    </td>
                                    <td className="whitespace-nowrap text-right">
                                        {formatAngka(Number(d.jumlah || 0))} {d.satuan}
                                        {/* HP: harga dilipat ke bawah qty agar subtotal tidak terpotong */}
                                        <p className="text-xs text-base-content/50 sm:hidden">× {formatAngka(Number(d.harga || 0))}</p>
                                    </td>
                                    <td className="hidden whitespace-nowrap text-right sm:table-cell">{formatAngka(Number(d.harga || 0))}</td>
                                    <td className="hidden whitespace-nowrap text-center sm:table-cell">{formatExp(d.expiredDate)}</td>
                                    <td className="whitespace-nowrap text-right font-semibold">{formatAngka(Number(d.jumlah || 0) * Number(d.harga || 0))}</td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            <div className="flex items-center justify-between gap-3 rounded-xl bg-linear-to-r from-primary to-blue-400 px-4 py-3 text-primary-content">
                <span className="text-sm">{isLoading ? "Total" : `Total · ${detail.length} barang, ${formatAngka(totalQty)} qty`}</span>
                <span className="whitespace-nowrap text-lg font-bold">Rp {formatAngka(Number(data.total || 0))}</span>
            </div>
        </div>
    );
}
