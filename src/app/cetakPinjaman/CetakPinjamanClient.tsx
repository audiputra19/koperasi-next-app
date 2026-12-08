"use client";

import { INFO_JENIS, bulanPertamaAngsuran, formatPersen, formatRupiah, hitungSimulasi, namaBulanAngsuran, statusTampil, terbilang } from "@/src/features/pinjaman/simulasi";
import { Pengaturan } from "@/src/types/pengaturan";
import { Pinjaman } from "@/src/types/pinjaman";
import { ArrowLeft, Printer } from "lucide-react";
import moment from "moment-timezone";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

interface Props {
    pinjaman: Pinjaman;
    pengaturan: Pengaturan;
}

const KOTA = "Sukabumi";

const SYARAT = [
    "Tercatat sebagai anggota koperasi",
    "Angsuran tidak dapat ditangguhkan",
    "Melalui Checking terlebih dahulu agar sesuai dengan kemampuan bayar",
];

const BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
const tanggalPanjang = (t: string) => {
    const m = moment(t).tz("Asia/Jakarta");
    return `${m.date()} ${BULAN[m.month()]} ${m.year()}`;
};

export default function CetakPinjamanClient({ pinjaman: p, pengaturan }: Props) {
    const router = useRouter();
    const info = INFO_JENIS[p.jenis];
    const sim = hitungSimulasi(p.jenis, p.jumlah, p.lamaAngsuran, p.bungaPersen);
    // lunas lewat top up tetap pinjaman yang pernah disetujui (tanda tangan & tanggal acc tetap tampil)
    const disetujui = p.status === "disetujui" || p.status === "lunas";
    const st = statusTampil(p);
    // bulan angsuran: dari tanggal acc; menunggu = perkiraan dari hari ini; ditolak/batal tanpa bulan
    const bulanPertama = disetujui && p.tanggalProses
        ? bulanPertamaAngsuran(p.tanggalProses)
        : p.status === "menunggu" ? bulanPertamaAngsuran(new Date()) : null;

    // watermark status di latar (opacity rendah): setuju/lunas biru, tolak merah, lainnya abu
    const watermark = (
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 flex items-center justify-center overflow-hidden select-none">
            <span
                className="-rotate-[30deg] text-[110px] font-black tracking-[0.15em] whitespace-nowrap opacity-[0.09] [print-color-adjust:exact]"
                style={{ color: st.kunci === "ditolak" ? "#dc2626" : st.kunci === "disetujui" || st.kunci === "lunas" ? "#2563eb" : "#6b7280" }}
            >
                {st.label.replace(/\s*\(.*\)/, "").toUpperCase()}
            </span>
        </div>
    );

    useEffect(() => {
        const judulLama = document.title;
        document.title = `formulir_${p.jenis}_${p.noPinjaman.replace(/\//g, "-")}`;
        return () => {
            document.title = judulLama;
        };
    }, [p.jenis, p.noPinjaman]);

    const baris = (label: string, isi: React.ReactNode) => (
        <tr>
            <td className="w-[170px] py-1 align-top">{label}</td>
            <td className="w-4 py-1 align-top">:</td>
            <td className="py-1 align-top">{isi}</td>
        </tr>
    );

    return (
        <div className="w-full max-w-[794px] text-black">
            {/* aplikasi terinstal (desktop/HP) tidak punya tombol Back browser */}
            <div className="mb-3 flex flex-wrap gap-2 print:hidden">
                <button
                    type="button"
                    onClick={() => (window.history.length > 1 ? router.back() : router.push(info.path))}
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
                <div className="relative isolate min-w-[640px] border-2 border-black bg-white px-10 py-8 text-[13px] leading-relaxed print:min-w-0 print:border-2">
                    {watermark}
                    {/* kop */}
                    <div className="flex items-center gap-5 border-b-2 border-black pb-3">
                        <Image src="/logo-koperasi" unoptimized alt="Logo Koperasi" width={90} height={90} className="h-[90px] w-[90px] shrink-0 object-contain" priority />
                        <div className="min-w-0 flex-1 text-center">
                            <p className="text-2xl tracking-wide uppercase">{pengaturan.namaKoperasi}</p>
                            {pengaturan.telepon1 && <p className="text-[11px] uppercase">{pengaturan.telepon1}</p>}
                            {pengaturan.telepon2 && <p className="text-[11px] uppercase">{pengaturan.telepon2}</p>}
                            {pengaturan.alamat && <p className="text-[11px] uppercase">{pengaturan.alamat}</p>}
                        </div>
                    </div>

                    <h1 className="mt-6 text-center text-lg font-bold">FORMULIR PINJAMAN DANA</h1>
                    <p className="text-center text-xs">{info.nama} · No. {p.noPinjaman}</p>

                    <p className="mt-6">Yang bertanda tangan di bawah ini :</p>
                    <table className="mt-2"><tbody>
                        {baris("Nama", p.nama)}
                        {baris("Status Karyawan", p.statusKaryawan || "-")}
                        {baris("Divisi", p.divisi || "-")}
                        {baris("Tahun Masuk Kerja", p.tahunMasuk || "-")}
                    </tbody></table>

                    <p className="mt-5">Dengan ini mengajukan pinjaman dana sbb :</p>
                    <table className="mt-2"><tbody>
                        {baris("Sebesar", <><b>{formatRupiah(p.jumlah)}</b> <i className="capitalize">({terbilang(p.jumlah)})</i></>)}
                        {baris("Lama Angsuran", `${p.lamaAngsuran} bulan`)}
                        {baris("Angsuran per Bulan", `${formatRupiah(sim.angsuranPerBulan)} (${sim.bungaPersen ? `bagi hasil ${formatPersen(sim.bungaPersen)} per bulan` : "tanpa bagi hasil"})`)}
                        {bulanPertama && baris("Mulai Angsuran", `${namaBulanAngsuran(bulanPertama, 1)} s/d ${namaBulanAngsuran(bulanPertama, p.lamaAngsuran)}${disetujui ? "" : " (perkiraan)"}`)}
                        {p.noTopup && baris("Top Up Pinjaman", `${p.noTopup} · sisa pokok ${formatRupiah(p.sisaPokokTopup)} dipotong`)}
                        {p.noTopup && baris("Dana Diterima", formatRupiah(p.diterima))}
                    </tbody></table>

                    <p className="mt-5">Dan menyetujui ketentuan/syarat-syarat di bawah ini :</p>
                    <ol className="mt-1 list-decimal pl-14">
                        {SYARAT.map((s) => <li key={s}>{s}</li>)}
                    </ol>

                    <p className="mt-6 pl-8">Keterangan : {p.keterangan}</p>
                    <p className="mt-5 pl-8">Demikian permohonan ini saya ajukan,</p>

                    <p className="mt-6">{KOTA}, {tanggalPanjang(p.tanggal)}</p>
                    {/* tanda tangan digital pemohon */}
                    <div className="flex h-24 items-end">
                        {p.ttdPengaju && (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={p.ttdPengaju} alt={`Tanda tangan ${p.nama}`} className="h-24 w-auto max-w-[260px] object-contain object-left-bottom" />
                        )}
                    </div>
                    <p>( {p.nama} )</p>

                    <p className="mt-8">{KOTA}, {disetujui && p.tanggalProses ? tanggalPanjang(p.tanggalProses) : "……………………………………………"}</p>
                    <p>Disetujui oleh,</p>
                    <p>Ketua Koperasi</p>
                    {/* tanda tangan digital penyetuju */}
                    <div className="flex h-24 items-end">
                        {disetujui && p.ttdPenyetuju && (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={p.ttdPenyetuju} alt="Tanda tangan penyetuju" className="h-24 w-auto max-w-[260px] object-contain object-left-bottom" />
                        )}
                    </div>
                    <p>{disetujui && p.userProses ? `( ${p.userProses} )` : "(……………………………………………)"}</p>
                    {p.status !== "menunggu" && (
                        <p className="mt-3 text-[11px] italic">
                            Status di aplikasi: {disetujui ? "Disetujui" : p.status === "ditolak" ? "Ditolak" : "Dibatalkan"}
                            {p.userProses ? ` oleh ${p.userProses}` : ""}{p.tanggalProses ? `, ${moment(p.tanggalProses).tz("Asia/Jakarta").format("DD/MM/YYYY HH:mm")}` : ""}
                            {p.catatanProses ? ` · ${p.catatanProses}` : ""}
                        </p>
                    )}
                </div>

                {/* lampiran: jadwal angsuran sampai lunas */}
                <div className="relative isolate mt-6 min-w-[640px] border-2 border-black bg-white px-10 py-8 text-[13px] break-before-page print:mt-0 print:min-w-0">
                    {watermark}
                    <h2 className="text-center text-base font-bold">LAMPIRAN · RINCIAN ANGSURAN</h2>
                    <p className="text-center text-xs">{info.nama} · No. {p.noPinjaman} · {p.nama}</p>

                    <table className="mt-5"><tbody>
                        {baris("Jumlah Pinjaman", formatRupiah(p.jumlah))}
                        {baris("Lama Angsuran", `${p.lamaAngsuran} bulan`)}
                        {baris("Bagi Hasil", sim.bungaPersen ? `${formatPersen(sim.bungaPersen)} per bulan` : "Tanpa bagi hasil")}
                        {baris("Angsuran per Bulan", formatRupiah(sim.angsuranPerBulan))}
                        {baris("Total Bagi Hasil", formatRupiah(sim.totalBunga))}
                        {baris("Total Bayar", formatRupiah(sim.totalBayar))}
                        {p.noTopup && baris("Sisa Pokok Top Up", `${formatRupiah(p.sisaPokokTopup)} (${p.noTopup})`)}
                        {p.noTopup && baris("Dana Diterima", formatRupiah(p.diterima))}
                        {p.lunasOleh && baris("Dilunasi", `Top up ${p.lunasOleh}`)}
                    </tbody></table>

                    <table className="mt-5 w-full border-collapse border border-black">
                        <thead>
                            <tr className="bg-gray-100">
                                <th className="border border-black px-2 py-1.5">Bulan</th>
                                <th className="border border-black px-2 py-1.5 text-right">Pokok</th>
                                <th className="border border-black px-2 py-1.5 text-right">Bagi Hasil</th>
                                <th className="border border-black px-2 py-1.5 text-right">Angsuran</th>
                                <th className="border border-black px-2 py-1.5 text-right">Sisa Pinjaman</th>
                            </tr>
                        </thead>
                        <tbody>
                            {sim.jadwal.map((b) => (
                                <tr key={b.bulanKe}>
                                    <td className="border border-black px-2 py-1 whitespace-nowrap">{bulanPertama ? namaBulanAngsuran(bulanPertama, b.bulanKe) : `Ke-${b.bulanKe}`}</td>
                                    <td className="border border-black px-2 py-1 text-right whitespace-nowrap">{b.pokok.toLocaleString("id-ID")}</td>
                                    <td className="border border-black px-2 py-1 text-right whitespace-nowrap">{b.bunga.toLocaleString("id-ID")}</td>
                                    <td className="border border-black px-2 py-1 text-right whitespace-nowrap">{b.angsuran.toLocaleString("id-ID")}</td>
                                    <td className="border border-black px-2 py-1 text-right whitespace-nowrap">{b.sisa === 0 ? "Lunas" : b.sisa.toLocaleString("id-ID")}</td>
                                </tr>
                            ))}
                        </tbody>
                        <tfoot>
                            <tr className="font-bold">
                                <td className="border border-black px-2 py-1.5 text-center">Total</td>
                                <td className="border border-black px-2 py-1.5 text-right whitespace-nowrap">{p.jumlah.toLocaleString("id-ID")}</td>
                                <td className="border border-black px-2 py-1.5 text-right whitespace-nowrap">{sim.totalBunga.toLocaleString("id-ID")}</td>
                                <td className="border border-black px-2 py-1.5 text-right whitespace-nowrap">{sim.totalBayar.toLocaleString("id-ID")}</td>
                                <td className="border border-black px-2 py-1.5" />
                            </tr>
                        </tfoot>
                    </table>
                </div>
            </div>
        </div>
    );
}
