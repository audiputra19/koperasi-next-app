"use client";

import moment from "moment-timezone";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { ArrowLeft } from "lucide-react";
import { Pengaturan } from "@/src/types/pengaturan";
import { JenisPinjaman, Pinjaman } from "@/src/types/pinjaman";
import { INFO_JENIS, progresPinjaman, statusTampil } from "@/src/features/pinjaman/simulasi";

interface Props {
    pengaturan: Pengaturan;
    dataLaporan: Pinjaman[];
    startDate: string;
    endDate: string;
    autoPrint?: string;
}

const angka = (n: number) => Math.round(n).toLocaleString("id-ID");

const URUTAN_JENIS: JenisPinjaman[] = ["kredit_barang", "kasbon", "sukarela"];

export default function LaporanPinjamanClient({
    dataLaporan,
    startDate,
    endDate,
    autoPrint,
    pengaturan
}: Props) {
    const router = useRouter();

    const date1 = moment(startDate).tz("Asia/Jakarta").format("DD/MM/YYYY");
    const date2 = moment(endDate).tz("Asia/Jakarta").format("DD/MM/YYYY");
    // filter per bulan (tgl 1 s/d akhir bulan yang sama) → kop menulis nama bulan
    // juga periode potong gaji (tanggal reset bulan lalu s/d sehari sebelumnya, mis. 21/11 - 20/12 = DESEMBER)
    const tglReset = Number(pengaturan.tanggalResetLimit) || 21;
    const awalPeriode = moment(startDate, "YYYY-MM-DD");
    const awalBulan = moment(endDate, "YYYY-MM-DD").startOf("month");
    const satuBulan = (awalPeriode.date() === 1 && endDate === awalPeriode.clone().endOf("month").format("YYYY-MM-DD"))
        || (tglReset > 1 && awalPeriode.date() === tglReset && endDate === awalPeriode.clone().add(1, "month").date(tglReset - 1).format("YYYY-MM-DD"));
    const NAMA_BULAN = ["JANUARI", "FEBRUARI", "MARET", "APRIL", "MEI", "JUNI", "JULI", "AGUSTUS", "SEPTEMBER", "OKTOBER", "NOVEMBER", "DESEMBER"];

    useEffect(() => {
        const fileName = `laporan_pinjaman_${moment(date1, "DD/MM/YYYY").format("YYYYMMDD")}_${moment(date2, "DD/MM/YYYY").format("YYYYMMDD")}`;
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
        return () => {
            document.title = prevTitle;
        };
    }, [autoPrint, date1, date2, router]);

    // terbayar & sisa pokok dihitung per hari ini (aturan sama dengan halaman pinjaman)
    const baris = dataLaporan.map((p) => ({ p, progres: progresPinjaman(p), status: statusTampil(p) }));

    // data dari page sudah hanya yang disetujui / lunas
    const total = baris.reduce((acc, { p, progres }) => {
        acc.jumlah += p.jumlah;
        acc.bagiHasil += p.totalBunga;
        acc.sisaPokok += progres.sisaPokok;
        return acc;
    }, { jumlah: 0, bagiHasil: 0, sisaPokok: 0 });

    const rekapJenis = URUTAN_JENIS.map((jenis) => {
        const cair = baris.filter(({ p }) => p.jenis === jenis);
        return {
            jenis,
            berjalan: cair.filter(({ progres }) => !progres.lunas).length,
            jumlah: cair.reduce((s, { p }) => s + p.jumlah, 0),
            bagiHasil: cair.reduce((s, { p }) => s + p.totalBunga, 0),
            sisaPokok: cair.reduce((s, { progres }) => s + progres.sisaPokok, 0),
        };
    });

    return (
        <div className="text-black bg-white w-full">
            {/* 12 kolom: dicetak mendatar */}
            <style>{`@page { size: A4 landscape; }`}</style>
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
                            <p className="font-bold whitespace-nowrap">LAPORAN PINJAMAN DISETUJUI</p>
                            {/* identitas koperasi dari menu Pengaturan */}
                            <p className="text-sm font-semibold">{pengaturan.namaKoperasi}</p>
                            {pengaturan.alamat && <p className="text-xs">{pengaturan.alamat}</p>}
                            {pengaturan.telepon1 && <p className="text-xs">{pengaturan.telepon1}</p>}
                            {pengaturan.telepon2 && <p className="text-xs">{pengaturan.telepon2}</p>}
                        </div>
                    </div>
                    <div className="text-right">
                        <p className="text-xs whitespace-nowrap">
                            {satuBulan ? `BULAN: ${NAMA_BULAN[awalBulan.month()]} ${awalBulan.year()}` : `PERIODE: ${date1} - ${date2}`}
                        </p>
                        {satuBulan && awalPeriode.date() !== 1 && <p className="text-[10px] whitespace-nowrap">{date1} - {date2}</p>}
                        <p className="text-[10px] whitespace-nowrap">Terbayar & sisa per {moment().tz("Asia/Jakarta").format("DD/MM/YYYY")}</p>
                    </div>
                </div>

                <div className="p-5 overflow-x-auto w-full print:p-0 print:overflow-visible">
                    <table className="w-full border-collapse min-w-[1000px] print:min-w-full print:table-fixed">
                        <thead className="border-t">
                            <tr className="text-sm text-black">
                                <th className="px-1 py-1 text-center print:w-[12%]">No Pinjaman</th>
                                <th className="px-1 py-1 text-center whitespace-nowrap print:w-[8%]">Tanggal</th>
                                <th className="px-1 py-1 text-center print:w-[9%]">Jenis</th>
                                <th className="px-1 py-1 text-center print:w-[7%]">NIK</th>
                                <th className="px-1 py-1 text-center print:w-[14%]">Nama</th>
                                <th className="px-1 py-1 text-right print:w-[8%]">Jumlah</th>
                                <th className="px-1 py-1 text-center print:w-[4%]">Lama</th>
                                <th className="px-1 py-1 text-right print:w-[8%]">Angsuran/Bln</th>
                                <th className="px-1 py-1 text-right print:w-[8%]">Bagi Hasil</th>
                                <th className="px-1 py-1 text-center print:w-[6%]">Terbayar</th>
                                <th className="px-1 py-1 text-right print:w-[8%]">Sisa Pokok</th>
                                <th className="px-1 py-1 text-center print:w-[8%]">Status</th>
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
                            {baris.length === 0 && (
                                <tr>
                                    <td colSpan={12} className="py-4 text-center text-xs">Tidak ada pinjaman disetujui pada periode ini.</td>
                                </tr>
                            )}
                            {baris.map(({ p, progres, status }) => {
                                return (
                                    <tr
                                        className="text-xs text-black print:break-inside-avoid"
                                        key={p.idPinjaman}
                                    >
                                        <td className="text-center px-1 py-1 break-all">{p.noPinjaman}</td>
                                        <td className="text-center px-1 py-1 whitespace-nowrap">{moment(p.tanggal).tz("Asia/Jakarta").format("DD/MM/YYYY")}</td>
                                        <td className="text-center px-1 py-1">{INFO_JENIS[p.jenis]?.nama ?? p.jenis}</td>
                                        <td className="text-center px-1 py-1 truncate">{p.kdPelanggan}</td>
                                        <td className="text-start px-1 py-1 truncate">{p.nama}</td>
                                        <td className="text-right px-1 py-1">{angka(p.jumlah)}</td>
                                        <td className="text-center px-1 py-1 whitespace-nowrap">{p.lamaAngsuran} bln</td>
                                        <td className="text-right px-1 py-1">{angka(p.angsuranPerBulan)}</td>
                                        <td className="text-right px-1 py-1">{angka(p.totalBunga)}</td>
                                        <td className="text-center px-1 py-1 whitespace-nowrap">{progres.terbayar}/{p.lamaAngsuran}</td>
                                        <td className="text-right px-1 py-1">{angka(progres.sisaPokok)}</td>
                                        <td className="text-center px-1 py-1 whitespace-nowrap">{status.label}</td>
                                    </tr>
                                );
                            })}
                        </tbody>
                        <tfoot>
                            <tr className="text-xs">
                                <th colSpan={5} className="text-right">Total</th>
                                <th className="text-right px-1 py-1">{angka(total.jumlah)}</th>
                                <th></th>
                                <th></th>
                                <th className="text-right px-1 py-1">{angka(total.bagiHasil)}</th>
                                <th></th>
                                <th className="text-right px-1 py-1">{angka(total.sisaPokok)}</th>
                                <th></th>
                            </tr>
                        </tfoot>
                    </table>

                    {/* rekap per jenis pinjaman */}
                    <p className="mt-6 mb-1 text-sm font-bold">REKAP PER JENIS</p>
                    <table className="w-full border-collapse min-w-[700px] print:min-w-full print:table-fixed print:break-inside-avoid">
                        <thead className="border-y">
                            <tr className="text-xs text-black">
                                <th className="px-1 py-1 text-start">Jenis</th>
                                <th className="px-1 py-1 text-center">Berjalan</th>
                                <th className="px-1 py-1 text-right">Total Pinjaman</th>
                                <th className="px-1 py-1 text-right">Bagi Hasil</th>
                                <th className="px-1 py-1 text-right">Sisa Pokok</th>
                            </tr>
                        </thead>
                        <tbody>
                            {rekapJenis.map((r) => (
                                <tr key={r.jenis} className="text-xs text-black">
                                    <td className="px-1 py-1">{INFO_JENIS[r.jenis].nama}</td>
                                    <td className="px-1 py-1 text-center">{r.berjalan}</td>
                                    <td className="px-1 py-1 text-right">{angka(r.jumlah)}</td>
                                    <td className="px-1 py-1 text-right">{angka(r.bagiHasil)}</td>
                                    <td className="px-1 py-1 text-right">{angka(r.sisaPokok)}</td>
                                </tr>
                            ))}
                        </tbody>
                        <tfoot className="border-t">
                            <tr className="text-xs">
                                <th className="px-1 py-1 text-start">Total</th>
                                <th className="px-1 py-1 text-center">{rekapJenis.reduce((s, r) => s + r.berjalan, 0)}</th>
                                <th className="px-1 py-1 text-right">{angka(total.jumlah)}</th>
                                <th className="px-1 py-1 text-right">{angka(total.bagiHasil)}</th>
                                <th className="px-1 py-1 text-right">{angka(total.sisaPokok)}</th>
                            </tr>
                        </tfoot>
                    </table>
                </div>
            </div>
        </div>
    );
}
