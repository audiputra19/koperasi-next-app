"use client";

import { Pengaturan } from "@/src/types/pengaturan";
import { Pinjaman } from "@/src/types/pinjaman";
import { ArrowLeft, Printer } from "lucide-react";
import moment from "moment-timezone";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

interface Props {
    daftar: Pinjaman[];
    tanggal: string; // tanggal acc "YYYY-MM-DD"
    pengaturan: Pengaturan;
}

const BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
const HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];

export default function CetakKasbonClient({ daftar, tanggal, pengaturan }: Props) {
    const router = useRouter();
    const t = moment.tz(tanggal, "YYYY-MM-DD", "Asia/Jakarta");
    const tanggalPanjang = `${HARI[t.day()]}, ${t.date()} ${BULAN[t.month()]} ${t.year()}`;
    const total = daftar.reduce((s, p) => s + p.jumlah, 0);

    useEffect(() => {
        const judulLama = document.title;
        document.title = `daftar_kasbon_${tanggal}`;
        return () => {
            document.title = judulLama;
        };
    }, [tanggal]);

    const sel = "border border-black px-2 py-1.5";

    return (
        <div className="w-full max-w-[794px] text-black">
            {/* margin kertas (globals.css memakai margin 0 untuk cetakan lain) */}
            <style>{`@page { size: A4 portrait; margin: 15mm; }`}</style>
            {/* aplikasi terinstal (desktop/HP) tidak punya tombol Back browser */}
            <div className="mb-3 flex flex-wrap gap-2 print:hidden">
                <button
                    type="button"
                    onClick={() => (window.history.length > 1 ? router.back() : router.push("/kasbon"))}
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
                <div className="min-w-[640px] bg-white text-[13px] print:min-w-0">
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

                    <h1 className="mt-8 text-center text-base font-bold">DAFTAR KASBON ANGGOTA</h1>

                    <table className="mt-6 w-full border-collapse border border-black"><tbody>
                        <tr>
                            <td className={`${sel} w-1/2`}>Tanggal</td>
                            <td className={sel}>{tanggalPanjang}</td>
                        </tr>
                    </tbody></table>

                    <table className="mt-6 w-full border-collapse border border-black">
                        <thead>
                            <tr>
                                <th className={`${sel} w-[52px] font-normal`}>NO.</th>
                                <th className={`${sel} font-normal`}>NAMA</th>
                                <th className={`${sel} w-[170px] font-normal`}>DIVISI/JABATAN</th>
                                <th className={`${sel} w-[130px] font-normal`}>JUMLAH</th>
                                <th className={`${sel} w-[140px] font-normal`}>TANDA TANGAN</th>
                            </tr>
                        </thead>
                        <tbody>
                            {daftar.map((p, i) => (
                                <tr key={p.idPinjaman} className="break-inside-avoid">
                                    <td className={`${sel} text-right`}>{i + 1}</td>
                                    <td className={sel}>{p.nama}</td>
                                    <td className={sel}>{p.divisi || "-"}</td>
                                    <td className={`${sel} text-right whitespace-nowrap`}>{p.jumlah.toLocaleString("id-ID")}</td>
                                    {/* kosong, diisi tangan di kertas */}
                                    <td className={`${sel} h-9`} />
                                </tr>
                            ))}
                            {daftar.length === 0 && (
                                <tr>
                                    <td colSpan={5} className={`${sel} py-6 text-center italic`}>Tidak ada kasbon yang disetujui pada tanggal ini.</td>
                                </tr>
                            )}
                            {/* baris biasa (bukan tfoot) agar tidak terulang di tiap halaman cetak */}
                            {daftar.length > 0 && (
                                <tr className="break-inside-avoid font-bold">
                                    <td colSpan={3} className={`${sel} text-center`}>TOTAL</td>
                                    <td className={`${sel} text-right whitespace-nowrap`}>{total.toLocaleString("id-ID")}</td>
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
