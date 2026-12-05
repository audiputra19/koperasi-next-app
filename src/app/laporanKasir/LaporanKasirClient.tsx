"use client";

import moment from "moment-timezone";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { DataLaporan, DataLaporanPembelian } from "@/src/types/laporan";
import { DaftarPenjualanDetail } from "@/src/types/penjualan";
import { DaftarPembelianDetail } from "@/src/types/pembelian";
import Image from "next/image";
import { ArrowLeft } from "lucide-react";
import { Pengaturan } from "@/src/types/pengaturan";

interface Props {
    pengaturan: Pengaturan;
    dataLaporan: DataLaporan[];
    dataLaporanPembelian: DataLaporanPembelian[];
    kasirDetails: Record<string, DaftarPenjualanDetail[]>;
    pembelianDetails: Record<string, DaftarPembelianDetail[]>;
    startDate: string;
    endDate: string;
    autoPrint?: string;
}

export default function LaporanKasirClient({
    dataLaporan,
    dataLaporanPembelian,
    kasirDetails,
    pembelianDetails,
    startDate,
    endDate,
    autoPrint,
    pengaturan
}: Props) {
    const router = useRouter();

    const date1 = moment(startDate).tz("Asia/Jakarta").format("DD/MM/YYYY");
    const date2 = moment(endDate).tz("Asia/Jakarta").format("DD/MM/YYYY");

    useEffect(() => {
        const fileName = `laporan_penjualan_kasir_${moment(date1, "DD/MM/YYYY").tz("Asia/Jakarta").format("YYYYMMDD")}_${moment(date2, "DD/MM/YYYY").tz("Asia/Jakarta").format("YYYYMMDD")}`;
        const prevTitle = document.title;
        document.title = fileName;

        if (autoPrint === "true") {
            const handleAfterPrint = () => {
                document.title = prevTitle;
                router.back();
            };

            window.addEventListener("afterprint", handleAfterPrint);

            const timeout = setTimeout(() => {
                window.print();
            }, 500);

            return () => {
                clearTimeout(timeout);
                window.removeEventListener("afterprint", handleAfterPrint);
                document.title = prevTitle;
            };
        }
    }, [autoPrint, date1, date2, router]);

    // Penjualan
    const totalItem = dataLaporan?.reduce((total, item) => {
        const detail = kasirDetails[item.idTransaksi];
        return total + (detail?.length || 0);
    }, 0) || 0;

    const totalAkhir = dataLaporan?.reduce((total, item) => {
        return total + item.total;
    }, 0) || 0;

    const totalMetode = dataLaporan?.reduce((acc, item) => {
        if (item.metode === 1) acc.tunai += item.total;
        if (item.metode === 2) acc.kredit += item.total;
        if (item.metode === 3) acc.qris += item.total;
        return acc;
    }, { tunai: 0, kredit: 0, qris: 0 }) || { tunai: 0, kredit: 0, qris: 0 };

    // Pembelian
    const totalItemPembelian = dataLaporanPembelian?.reduce((total, item) => {
        const detail = pembelianDetails[item.idTransaksi];
        return total + (detail?.length || 0);
    }, 0) || 0;

    const totalAkhirPembelian = dataLaporanPembelian?.reduce((total, item) => {
        return total + item.total;
    }, 0) || 0;

    const grandTotalAll = totalMetode.tunai - totalAkhirPembelian;

    return (
        <div className="text-black bg-white w-full">
            {/* aplikasi terinstal (desktop/HP) tidak punya tombol Back browser */}
            <div className="mb-3 print:hidden">
                <button
                    type="button"
                    onClick={() => (window.history.length > 1 ? router.back() : router.push("/laporan"))}
                    className="inline-flex h-9 items-center gap-2 rounded-lg border border-gray-300 px-3 text-sm font-medium text-gray-700 hover:bg-gray-100 cursor-pointer"
                >
                    <ArrowLeft size={16} /> Kembali
                </button>
            </div>
            <div className="border border-dashed bg-white text-black min-w-max md:min-w-0 print:min-w-full print:border-none">
                <div className="flex justify-between p-5 gap-4">
                    <div className="flex gap-3">
                        <Image
                            src="/logo-koperasi"
                            unoptimized
                            alt="Logo Koperasi"
                            width={110}
                            height={110}
                            className="z-999 object-contain"
                            priority
                        />
                        <div className="w-[250px]">
                            <p className="font-bold">LAPORAN KASIR</p>
                            {/* identitas koperasi dari menu Pengaturan */}
                            <p className="text-sm font-semibold">{pengaturan.namaKoperasi}</p>
                            {pengaturan.alamat && <p className="text-xs">{pengaturan.alamat}</p>}
                            {pengaturan.telepon1 && <p className="text-xs">{pengaturan.telepon1}</p>}
                            {pengaturan.telepon2 && <p className="text-xs">{pengaturan.telepon2}</p>}
                        </div>
                    </div>
                    <div>
                        <p className="text-xs whitespace-nowrap">PERIODE: {date1} - {date2}</p>
                    </div>
                </div>

                <div className="p-5 overflow-x-auto w-full print:p-0 print:overflow-visible">
                    <table className="w-full border-collapse min-w-[800px] print:min-w-full print:table-fixed">
                        <thead className="border-t">
                            <tr className="text-sm text-black">
                                <th className="px-1 py-1 text-center print:w-[18%]">No Transaksi</th>
                                <th className="px-1 py-1 text-center print:w-[18%]">Tanggal</th>
                                <th className="px-1 py-1 text-center print:w-[10%]">NIK</th>
                                <th className="px-1 py-1 text-center print:w-[30%]">Nama</th>
                                <th className="px-1 py-1 text-center print:w-[8%]">Jml Item</th>
                                <th className="px-1 py-1 text-right print:w-[12%]">Total</th>
                                <th className="px-1 py-1 text-right print:w-[11%]">Tunai</th>
                                <th className="px-1 py-1 text-right print:w-[11%]">Kredit</th>
                                <th className="px-1 py-1 text-right print:w-[11%]">QRIS</th>
                            </tr>
                        </thead>

                        <tbody>
                            <tr>
                                <td colSpan={12} className="h-2">
                                    <div className="border-t"></div>
                                </td>
                            </tr>
                            <tr>
                                <td colSpan={12}>
                                    <div className="border-t"></div>
                                </td>
                            </tr>
                            {dataLaporan?.map(item => {
                                const detail = kasirDetails[item.idTransaksi];
                                const jumlahItem = detail?.length;
                                let tunai = 0;
                                let kredit = 0;
                                let qris = 0;
                                if (item.metode === 1) {
                                    tunai = item.total;
                                } else if (item.metode === 2) {
                                    kredit = item.total;
                                } else if (item.metode === 3) {
                                    qris = item.total;
                                }

                                const tanggal = moment(item.tanggal).tz("Asia/Jakarta").format("YYYY-MM-DD HH:mm:ss");

                                return (
                                    <tr
                                        className="text-xs text-black print:break-inside-avoid"
                                        key={item.idTransaksi}
                                    >
                                        <td className="text-center px-1 py-1 break-all">{item.idTransaksi}</td>
                                        <td className="text-center px-1 py-1 text-[10px] md:text-xs">{tanggal}</td>
                                        <td className="text-center px-1 py-1 truncate">{item.kdPelanggan}</td>
                                        <td className="text-start px-1 py-1 truncate">{item.namaPelanggan}</td>
                                        <td className="text-center px-1 py-1">{jumlahItem}</td>
                                        <td className="text-right px-1 py-1">{item.total.toLocaleString("id-ID")}</td>
                                        <td className="text-right px-1 py-1">{tunai.toLocaleString("id-ID")}</td>
                                        <td className="text-right px-1 py-1">{kredit.toLocaleString("id-ID")}</td>
                                        <td className="text-right px-1 py-1">{qris.toLocaleString("id-ID")}</td>
                                    </tr>
                                );
                            })}
                        </tbody>
                        <tfoot>
                            <tr className="text-xs">
                                <th colSpan={4} className="text-right">Total</th>
                                <th className="text-center px-2 py-1">{totalItem.toLocaleString("id-ID")}</th>
                                <th className="text-right px-2 py-1">{totalAkhir.toLocaleString("id-ID")}</th>
                                <th className="text-right px-2 py-1">{totalMetode.tunai.toLocaleString("id-ID")}</th>
                                <th className="text-right px-2 py-1">{totalMetode.kredit.toLocaleString("id-ID")}</th>
                                <th className="text-right px-2 py-1">{totalMetode.qris.toLocaleString("id-ID")}</th>
                            </tr>
                        </tfoot>
                    </table>

                    <table className="mt-5 w-full border-collapse min-w-[800px] print:min-w-full print:table-fixed">
                        <thead className="border-t">
                            <tr className="text-sm text-black">
                                <th className="px-1 py-1 text-center print:w-[18%]">No Transaksi</th>
                                <th className="px-1 py-1 text-center print:w-[18%]">Tanggal</th>
                                <th className="px-1 py-1 text-center print:w-[10%]">NIK</th>
                                <th className="px-1 py-1 text-center print:w-[30%]">Nama</th>
                                <th className="px-1 py-1 text-center print:w-[8%]">Jml Item</th>
                                <th className="px-1 py-1 text-right print:w-[12%]">Total</th>
                            </tr>
                        </thead>

                        <tbody>
                            <tr>
                                <td colSpan={12} className="h-2">
                                    <div className="border-t"></div>
                                </td>
                            </tr>
                            <tr>
                                <td colSpan={12}>
                                    <div className="border-t"></div>
                                </td>
                            </tr>
                            {dataLaporanPembelian?.map(item => {
                                const detail = pembelianDetails[item.idTransaksi];
                                const jumlahItem = detail?.length;

                                const tanggal = moment(item.tanggal).tz("Asia/Jakarta").format("YYYY-MM-DD HH:mm:ss");

                                return (
                                    <tr
                                        className="text-xs text-black print:break-inside-avoid"
                                        key={item.idTransaksi}
                                    >
                                        <td className="text-center px-1 py-1 break-all">{item.idTransaksi}</td>
                                        <td className="text-center px-1 py-1 text-[10px] md:text-xs">{tanggal}</td>
                                        <td className="text-center px-1 py-1 truncate">{item.kdSupplier}</td>
                                        <td className="text-start px-1 py-1 truncate">{item.namaSupplier}</td>
                                        <td className="text-center px-1 py-1">{jumlahItem}</td>
                                        <td className="text-right px-1 py-1">{item.total.toLocaleString("id-ID")}</td>
                                    </tr>
                                );
                            })}
                        </tbody>
                        <tfoot>
                            <tr className="text-xs">
                                <th colSpan={4} className="text-right">Total</th>
                                <th className="text-center px-2 py-1">{totalItemPembelian.toLocaleString("id-ID")}</th>
                                <th className="text-right px-2 py-1">{totalAkhirPembelian.toLocaleString("id-ID")}</th>
                            </tr>
                        </tfoot>
                    </table>

                    <div className="border-t border-b mt-5">
                        <div className="flex justify-end text-sm text-black font-semibold">
                            <div className="text-right px-2 py-2">
                                Total Keseluruhan
                            </div>
                            <div className="text-center px-2 py-2">
                                Rp. {grandTotalAll.toLocaleString("id-ID")}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}