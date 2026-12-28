"use client";

import moment from "moment-timezone";
import { Fragment, useEffect } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { ArrowLeft, SheetIcon } from "lucide-react";
import { Pengaturan } from "@/src/types/pengaturan";
import { BarisRekapTagihan, DataRekapTagihan } from "@/src/types/laporan";
import { exportRekapTagihanExcel, jumlahRekapTagihan } from "@/src/features/laporan/excel/rekapTagihanExcel";
import { useToast } from "@/src/context/ToastContext";

interface Props {
    pengaturan: Pengaturan;
    data: DataRekapTagihan;
    autoPrint?: string;
}

const angka = (n: number) => (n ? Math.round(n).toLocaleString("id-ID") : "-");
const NAMA_BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];

export default function LaporanRekapTagihanClient({ pengaturan, data, autoPrint }: Props) {
    const router = useRouter();
    const { showToast } = useToast();
    const { kolomTitipan } = data;

    useEffect(() => {
        const prevTitle = document.title;
        document.title = `rekap_tagihan_koperasi_${data.bulan.replace("-", "")}`;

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
    }, [autoPrint, data.bulan, router]);

    const karyawan = data.baris.filter((b) => b.karyawan);
    const umum = data.baris.filter((b) => !b.karyawan);
    const total = jumlahRekapTagihan(data.baris, kolomTitipan);
    const jumlahKolom = 13 + kolomTitipan.length;
    const hariIni = moment().tz("Asia/Jakarta");

    const sel = "border border-black px-1 py-0.5";
    const barisAnggota = (b: BarisRekapTagihan, no: number) => (
        <tr key={b.kode} className="print:break-inside-avoid">
            <td className={`${sel} text-center`}>{no}</td>
            <td className={`${sel} text-center whitespace-nowrap`}>{b.kode}</td>
            <td className={`${sel} text-start`}>{b.nama}</td>
            <td className={`${sel} text-right`}>{angka(b.bon)}</td>
            <td className={`${sel} text-right`}>{angka(b.pulsa)}</td>
            <td className={`${sel} text-right`}>{angka(b.kasbon)}</td>
            <td className={`${sel} text-right`}>{angka(b.pinjamanSukarela)}</td>
            <td className={`${sel} text-right`}>{angka(b.kbAngsuran)}</td>
            <td className={`${sel} text-center`}>{b.kbAngsuran ? b.kbSisa : "-"}</td>
            {kolomTitipan.map((k) => (
                <td key={k} className={`${sel} text-right`}>{angka(b.titipan[k] ?? 0)}</td>
            ))}
            <td className={`${sel} text-right font-semibold`}>{angka(b.totalPiutang)}</td>
            <td className={`${sel} text-right`}>{angka(b.sukarela)}</td>
            <td className={`${sel} text-right`}>{angka(b.wajib)}</td>
            <td className={`${sel} text-right font-bold`}>{angka(b.net)}</td>
        </tr>
    );
    const barisTotal = (label: string, daftar: BarisRekapTagihan[]) => {
        const t = jumlahRekapTagihan(daftar, kolomTitipan);
        return (
            <tr className="bg-gray-100 font-bold print:break-inside-avoid">
                <td colSpan={3} className={`${sel} text-center`}>{label}</td>
                <td className={`${sel} text-right`}>{angka(t.bon)}</td>
                <td className={`${sel} text-right`}>{angka(t.pulsa)}</td>
                <td className={`${sel} text-right`}>{angka(t.kasbon)}</td>
                <td className={`${sel} text-right`}>{angka(t.pinjamanSukarela)}</td>
                <td className={`${sel} text-right`}>{angka(t.kbAngsuran)}</td>
                <td className={sel}></td>
                {kolomTitipan.map((k) => (
                    <td key={k} className={`${sel} text-right`}>{angka(t.titipan[k])}</td>
                ))}
                <td className={`${sel} text-right`}>{angka(t.totalPiutang)}</td>
                <td className={`${sel} text-right`}>{angka(t.sukarela)}</td>
                <td className={`${sel} text-right`}>{angka(t.wajib)}</td>
                <td className={`${sel} text-right`}>{angka(t.net)}</td>
            </tr>
        );
    };
    const kelompok = (judul: string, daftar: BarisRekapTagihan[], labelTotal: string) =>
        daftar.length > 0 && (
            <Fragment key={judul}>
                <tr>
                    <td colSpan={jumlahKolom} className={`${sel} font-bold`}>{judul}</td>
                </tr>
                {daftar.map((b, i) => barisAnggota(b, i + 1))}
                {barisTotal(labelTotal, daftar)}
            </Fragment>
        );

    const rekapJenis = [
        { nama: "Bon Belanja (kredit)", nilai: total.bon },
        { nama: "Tagihan Pulsa", nilai: total.pulsa },
        { nama: "Kasbon", nilai: total.kasbon },
        { nama: "Pinjaman Sukarela", nilai: total.pinjamanSukarela },
        { nama: "Kredit Barang - Pokok", nilai: total.kbPokok },
        { nama: "Kredit Barang - Bagi Hasil", nilai: total.kbBagiHasil },
        ...kolomTitipan.map((k) => ({ nama: `Titipan ${k}`, nilai: total.titipan[k] })),
        { nama: "Simpanan Sukarela", nilai: total.sukarela },
        { nama: "Simpanan Wajib", nilai: total.wajib },
    ];

    const penandaTangan = [
        { jabatan: pengaturan.ttdKoperasiJabatan || "Ka. Koperasi", nama: pengaturan.ttdKoperasiNama },
        { jabatan: pengaturan.ttdHrdJabatan || "Ka. HRD", nama: pengaturan.ttdHrdNama },
    ];

    const unduhExcel = () => {
        const hasil = exportRekapTagihanExcel(data, pengaturan.namaKoperasi);
        if (!hasil.success) showToast(hasil.message ?? "Gagal membuat file Excel.", "warning");
    };

    return (
        <div className="text-black bg-white w-full">
            <style>{`@page { size: A4 landscape; margin: 8mm; }`}</style>
            {/* aplikasi terinstal (desktop/HP) tidak punya tombol Back browser */}
            <div className="mb-3 flex flex-wrap gap-2 print:hidden">
                <button
                    type="button"
                    onClick={() => (window.history.length > 1 ? router.back() : router.push("/laporan"))}
                    className="inline-flex h-9 items-center gap-2 rounded-lg border border-gray-300 px-3 text-sm font-medium text-gray-700 hover:bg-gray-100 cursor-pointer"
                >
                    <ArrowLeft size={16} /> Kembali
                </button>
                <button
                    type="button"
                    onClick={unduhExcel}
                    className="inline-flex h-9 items-center gap-2 rounded-lg border border-gray-300 px-3 text-sm font-medium text-gray-700 hover:bg-gray-100 cursor-pointer"
                >
                    <SheetIcon size={16} /> Excel
                </button>
            </div>
            <div className="border border-dashed bg-white text-black min-w-max md:min-w-0 print:min-w-full print:border-none">
                <div className="flex justify-between p-5 gap-4 print:px-0 print:pt-0">
                    <div className="flex gap-3">
                        <Image
                            src="/logo-koperasi"
                            unoptimized
                            alt="Logo Koperasi"
                            width={90}
                            height={90}
                            className="z-999 object-contain"
                            priority
                        />
                        <div className="w-[300px]">
                            <p className="font-bold whitespace-nowrap">DAFTAR POTONGAN BON KOPERASI KARYAWAN</p>
                            <p className="text-sm font-semibold">{pengaturan.namaKoperasi}</p>
                            {pengaturan.alamat && <p className="text-xs">{pengaturan.alamat}</p>}
                            {pengaturan.telepon1 && <p className="text-xs">{pengaturan.telepon1}</p>}
                        </div>
                    </div>
                    <div className="text-right">
                        <p className="text-sm font-bold whitespace-nowrap">PERIODE : {data.judulBulan.toUpperCase()}</p>
                        <p className="text-[10px] whitespace-nowrap">
                            Bon belanja {moment(data.belanjaDari).format("DD/MM/YYYY")} - {moment(data.belanjaSampai).format("DD/MM/YYYY")}
                        </p>
                    </div>
                </div>

                <div className="px-5 pb-5 overflow-x-auto w-full print:p-0 print:overflow-visible">
                    <table className="w-full border-collapse text-[10px] print:text-[8.5px]">
                        <thead>
                            <tr className="bg-gray-100">
                                <th rowSpan={2} className={sel}>NO</th>
                                <th rowSpan={2} className={sel}>NIK</th>
                                <th rowSpan={2} className={`${sel} min-w-[150px] print:min-w-0`}>NAMA</th>
                                <th rowSpan={2} className={sel}>Bon Belanja</th>
                                <th rowSpan={2} className={sel}>Tagihan Pulsa</th>
                                <th rowSpan={2} className={sel}>Kasbon</th>
                                <th rowSpan={2} className={sel}>Pinjaman<br />Sukarela</th>
                                <th colSpan={2} className={sel}>Kredit Barang</th>
                                {kolomTitipan.length > 0 && <th colSpan={kolomTitipan.length} className={sel}>Titipan Dana</th>}
                                <th rowSpan={2} className={sel}>TOTAL PIUTANG</th>
                                <th colSpan={2} className={sel}>Simpanan</th>
                                <th rowSpan={2} className={sel}>NET</th>
                            </tr>
                            <tr className="bg-gray-100">
                                <th className={sel}>Angsuran</th>
                                <th className={sel}>Sisa</th>
                                {kolomTitipan.map((k) => (
                                    <th key={k} className={sel}>{k}</th>
                                ))}
                                <th className={sel}>Sukarela</th>
                                <th className={sel}>Wajib</th>
                            </tr>
                        </thead>
                        <tbody>
                            {data.baris.length === 0 && (
                                <tr>
                                    <td colSpan={jumlahKolom} className={`${sel} py-4 text-center`}>Tidak ada tagihan di bulan ini.</td>
                                </tr>
                            )}
                            {kelompok("Karyawan", karyawan, "TOTAL KARYAWAN")}
                            {kelompok("Non Karyawan", umum, "TOTAL NON KARYAWAN")}
                            {karyawan.length > 0 && umum.length > 0 && barisTotal("TOTAL", data.baris)}
                        </tbody>
                    </table>
                    <p className="mt-1 text-[9px] print:text-[8px]">
                        Sisa = sisa kali angsuran kredit barang sesudah bulan ini. Total Piutang tidak termasuk simpanan; NET = Total Piutang + Simpanan Sukarela + Simpanan Wajib.
                    </p>

                    {/* rekap per jenis (sheet "Tagihan" di Excel) + tanda tangan */}
                    <div className="mt-5 flex flex-wrap items-start justify-between gap-8 print:break-inside-avoid">
                        <table className="w-[340px] border-collapse text-[10px]">
                            <thead>
                                <tr className="bg-gray-100">
                                    <th colSpan={2} className={`${sel} text-start`}>TAGIHAN KOPERASI {data.judulBulan.toUpperCase()}</th>
                                </tr>
                            </thead>
                            <tbody>
                                {rekapJenis.map((r) => (
                                    <tr key={r.nama}>
                                        <td className={sel}>{r.nama}</td>
                                        <td className={`${sel} text-right`}>{angka(r.nilai)}</td>
                                    </tr>
                                ))}
                                <tr className="font-bold">
                                    <td className={sel}>TOTAL POTONGAN</td>
                                    <td className={`${sel} text-right`}>{angka(total.net)}</td>
                                </tr>
                            </tbody>
                        </table>

                        <div className="text-[11px]">
                            <p className="mb-1 text-right">Sukabumi, {hariIni.date()} {NAMA_BULAN[hariIni.month()]} {hariIni.year()}</p>
                            <div className="grid grid-cols-2 gap-10 text-center">
                                {penandaTangan.map((p, i) => (
                                    <div key={i} className="w-[160px]">
                                        <p>{i === 0 ? "Dibuat oleh," : "Mengetahui,"}</p>
                                        <div className="h-16" />
                                        <p className="font-semibold underline underline-offset-2">{p.nama || "(.................................)"}</p>
                                        <p>{p.jabatan}</p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
