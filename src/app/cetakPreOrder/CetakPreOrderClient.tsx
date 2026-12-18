"use client";

import { formatPeriode } from "@/src/components/penjualan/DaftarPreOrderTable";
import { labelStatusPesanan } from "@/src/components/penjualan/DaftarPesananPreOrderTable";
import { PesananPreOrder, PreOrder } from "@/src/types/belanja";
import { Pengaturan } from "@/src/types/pengaturan";
import { ArrowLeft, Printer } from "lucide-react";
import moment from "moment-timezone";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

interface Props {
    po: PreOrder;
    daftar: PesananPreOrder[]; // sudah difilter status/barang
    status: string; // "" = semua kecuali dibatalkan
    namaBarang: string; // "" = semua barang
    pengaturan: Pengaturan;
}

export default function CetakPreOrderClient({ po, daftar, status, namaBarang, pengaturan }: Props) {
    const router = useRouter();
    // tanpa harga: baris total berisi jumlah per barang
    const totalBarang = Object.values(daftar.reduce<Record<string, { namaItem: string; satuan: string; jumlah: number }>>((acc, p) => {
        for (const d of p.items) {
            acc[d.kodeItem] ??= { namaItem: d.namaItem, satuan: d.satuan, jumlah: 0 };
            acc[d.kodeItem].jumlah += d.jumlah;
        }
        return acc;
    }, {}));
    const kembali = `/preOrder?id=${po.idPo}`;

    useEffect(() => {
        const judulLama = document.title;
        document.title = `pesanan_${po.noPo.replaceAll("/", "-")}`;
        return () => {
            document.title = judulLama;
        };
    }, [po.noPo]);

    const sel = "border border-black px-2 py-1.5";
    const info: [string, string][] = [
        ["Pre Order", `${po.judul} (${po.noPo})`],
        ["Periode", formatPeriode(po)],
        ["Barang", namaBarang || "Semua barang"],
        ["Status Pesanan", status ? (labelStatusPesanan[status] ?? status) : "Menunggu & Selesai"],
    ];

    return (
        <div className="w-full max-w-[794px] text-black">
            {/* margin kertas (globals.css memakai margin 0 untuk cetakan lain) */}
            <style>{`@page { size: A4 portrait; margin: 15mm; }`}</style>
            {/* aplikasi terinstal (desktop/HP) tidak punya tombol Back browser */}
            <div className="mb-3 flex flex-wrap gap-2 print:hidden">
                <button
                    type="button"
                    onClick={() => (window.history.length > 1 ? router.back() : router.push(kembali))}
                    className="inline-flex h-9 items-center gap-2 rounded-lg border border-gray-300 px-3 text-sm font-medium text-gray-700 hover:bg-gray-100 cursor-pointer"
                >
                    <ArrowLeft size={16} /> Kembali
                </button>
                <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex h-9 items-center gap-2 rounded-lg bg-primary px-3 text-sm font-semibold text-primary-content hover:opacity-90 cursor-pointer"
                >
                    <Printer size={16} /> Cetak
                </button>
            </div>

            <div className="overflow-x-auto print:overflow-visible">
                <div className="min-w-[680px] bg-white text-[12px] print:min-w-0">
                    {/* kop dalam kotak */}
                    <div className="flex items-center gap-5 border border-black px-5 py-3">
                        <Image src="/logo-koperasi" unoptimized alt="Logo Koperasi" width={90} height={90} className="h-[90px] w-[90px] shrink-0 object-contain" priority />
                        <div className="min-w-0 flex-1 text-center">
                            <p className="text-2xl tracking-wide uppercase">{pengaturan.namaKoperasi}</p>
                            {pengaturan.telepon1 && <p className="text-[11px] uppercase">{pengaturan.telepon1}</p>}
                            {pengaturan.telepon2 && <p className="text-[11px] uppercase">{pengaturan.telepon2}</p>}
                            {pengaturan.alamat && <p className="text-[11px] uppercase">{pengaturan.alamat}</p>}
                        </div>
                    </div>

                    <h1 className="mt-8 text-center text-base font-bold">DAFTAR PESANAN PRE ORDER</h1>

                    <table className="mt-6 w-full border-collapse border border-black"><tbody>
                        {info.map(([label, isi]) => (
                            <tr key={label}>
                                <td className={`${sel} w-[30%]`}>{label}</td>
                                <td className={sel}>{isi}</td>
                            </tr>
                        ))}
                    </tbody></table>

                    <table className="mt-6 w-full border-collapse border border-black">
                        <thead>
                            <tr>
                                <th className={`${sel} w-[36px] font-normal`}>NO.</th>
                                <th className={`${sel} w-[132px] font-normal`}>NO. PESANAN</th>
                                <th className={`${sel} w-[78px] font-normal`}>TANGGAL</th>
                                <th className={`${sel} font-normal`}>NAMA PELANGGAN</th>
                                <th className={`${sel} font-normal`}>PESANAN</th>
                                <th className={`${sel} w-[120px] font-normal whitespace-nowrap`}>TANDA TANGAN</th>
                            </tr>
                        </thead>
                        <tbody>
                            {daftar.map((p, i) => (
                                <tr key={p.idPesanan} className="break-inside-avoid">
                                    <td className={`${sel} text-right`}>{i + 1}</td>
                                    <td className={`${sel} whitespace-nowrap`}>{p.noPesanan}</td>
                                    <td className={`${sel} text-center whitespace-nowrap`}>
                                        {moment(p.tanggalUbah ?? p.tanggal).tz("Asia/Jakarta").format("DD/MM/YYYY")}
                                    </td>
                                    <td className={sel}>{p.namaPelanggan}</td>
                                    <td className={sel}>
                                        {p.items.map((d) => (
                                            <div key={d.kodeItem}>{d.namaItem} × {d.jumlah.toLocaleString("id-ID")} {d.satuan}</div>
                                        ))}
                                    </td>
                                    {/* kosong, diisi tangan di kertas */}
                                    <td className={`${sel} h-9`} />
                                </tr>
                            ))}
                            {daftar.length === 0 && (
                                <tr>
                                    <td colSpan={6} className={`${sel} py-6 text-center italic`}>Tidak ada pesanan.</td>
                                </tr>
                            )}
                            {/* baris biasa (bukan tfoot) agar tidak terulang di tiap halaman cetak */}
                            {daftar.length > 0 && (
                                <tr className="break-inside-avoid font-bold">
                                    <td colSpan={4} className={`${sel} text-center`}>TOTAL</td>
                                    <td className={sel}>
                                        {totalBarang.map((b) => (
                                            <div key={b.namaItem}>{b.namaItem} × {b.jumlah.toLocaleString("id-ID")} {b.satuan}</div>
                                        ))}
                                    </td>
                                    <td className={sel} />
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
