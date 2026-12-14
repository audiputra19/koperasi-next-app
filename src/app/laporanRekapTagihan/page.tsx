import moment from "moment-timezone";
import { redirect } from "next/navigation";
import LaporanRekapTagihanClient from "./LaporanRekapTagihanClient";
import { PengaturanService } from "@/src/features/pengaturan/pengaturan.service";
import { MenuService } from "@/src/features/menu/menu.service";
import { PenjualanService } from "@/src/features/penjualan/penjualan.service";
import { PinjamanService } from "@/src/features/pinjaman/pinjaman.service";
import { SimpananService } from "@/src/features/simpanan/simpanan.service";
import { TitipanDanaService } from "@/src/features/titipanDana/titipanDana.service";
import { bulanPertamaAngsuran, hitungSimulasi } from "@/src/features/pinjaman/simulasi";
import { getSession } from "@/src/lib/session";
import { bolehAksi } from "@/src/lib/roleAccess";
import { BarisRekapTagihan, DataRekapTagihan } from "@/src/types/laporan";

interface PageProps {
    searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

const TZ = "Asia/Jakarta";
const NAMA_BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];

// Rekap tagihan potong gaji 1 bulan (format Excel "Rekap Tagihan Koperasi ke SKN"), aturan sama dengan Ringkasan anggota:
// bulan = bulan periode akhir filter; bon = belanja kredit tgl reset bulan lalu s/d sehari sebelum tgl reset bulan itu;
// angsuran pinjaman bulan itu; titipan dana & tagihan pulsa bulan itu; simpanan wajib dari Pengaturan.
export default async function LaporanRekapTagihan({ searchParams }: PageProps) {
    const params = await searchParams;
    const [session, hakAkses, pengaturan] = await Promise.all([
        getSession(),
        PengaturanService.getHakAkses(),
        PengaturanService.getPengaturan(),
    ]);
    if (!bolehAksi(session?.role, "laporan.rekapTagihan", hakAkses)) redirect("/laporan");

    const endDate = (params.endDate as string) || moment().tz(TZ).format("YYYY-MM-DD");
    const bulanAwal = moment.tz(`${endDate.slice(0, 7)}-01`, "YYYY-MM-DD", TZ);
    const bulan = bulanAwal.format("YYYY-MM");
    const kdPelanggan = (params.kdPelanggan as string) || "";
    const autoPrint = (params.autoPrint as string) || undefined;

    const tglReset = Number(pengaturan.data.tanggalResetLimit) || 21;
    const belanjaDari = tglReset === 1 ? bulanAwal.clone() : bulanAwal.clone().subtract(1, "month").date(tglReset);
    const belanjaSampai = tglReset === 1 ? bulanAwal.clone().endOf("month") : bulanAwal.clone().date(tglReset - 1);

    const [pelangganList, penjualanList, pinjamanList, saldoList, titipanBulan, pulsaBulan] = await Promise.all([
        MenuService.getDaftarPelanggan().catch(() => []),
        PenjualanService.getDaftarPenjualan(belanjaDari.format("YYYY-MM-DD"), belanjaSampai.format("YYYY-MM-DD")).catch(() => []),
        PinjamanService.getDaftarPinjaman({}).catch(() => []),
        SimpananService.getSaldoSimpanan().catch(() => []),
        TitipanDanaService.getTitipanDana(bulan).catch(() => null),
        TitipanDanaService.getTagihanPulsa(bulan).catch(() => null),
    ]);

    const daftarPelanggan = Array.isArray(pelangganList) ? pelangganList : [];
    const infoPelanggan = new Map(daftarPelanggan.map((p) => [String(p.kode), p]));
    const punyaSimpanan = new Set((Array.isArray(saldoList) ? saldoList : []).map((s) => String(s.kdPelanggan)));
    const wajibBulanan = Number(pengaturan.data.simpananWajibBulanan) || 0;

    const peta = new Map<string, BarisRekapTagihan>();
    const ambil = (kode: string, nama?: string, karyawan?: boolean) => {
        let b = peta.get(kode);
        if (!b) {
            const p = infoPelanggan.get(kode);
            b = {
                kode, nama: p?.nama || nama || kode, karyawan: p ? p.sumber !== "umum" : karyawan ?? true,
                bon: 0, pulsa: 0, kasbon: 0, kbPokok: 0, kbBagiHasil: 0, kbAngsuran: 0, kbSisa: 0, titipan: {}, totalPiutang: 0, wajib: 0, net: 0,
            };
            peta.set(kode, b);
        }
        return b;
    };

    // simpanan wajib: anggota koperasi (kategori 1) atau yang sudah punya simpanan
    if (wajibBulanan > 0) {
        for (const p of daftarPelanggan) {
            if (p.sumber === "umum") continue;
            if (Number(p.idKategori) === 1 || punyaSimpanan.has(String(p.kode))) ambil(String(p.kode)).wajib = wajibBulanan;
        }
    }

    // bon belanja = penjualan metode kredit
    for (const j of Array.isArray(penjualanList) ? penjualanList : []) {
        if (Number(j.metode) !== 2) continue;
        ambil(String(j.kdPelanggan), j.namaPelanggan, j.sumber !== "umum").bon += Number(j.total || 0);
    }

    // tagihan pulsa per transaksi
    for (const x of pulsaBulan?.data ?? []) ambil(String(x.kdPelanggan), x.nama).pulsa += Number(x.hargaJual || 0);

    // titipan dana, kolom per nama titipan (urutan sesuai data tersimpan)
    const kolomTitipan: string[] = [];
    for (const x of titipanBulan?.data ?? []) {
        if (!kolomTitipan.includes(x.keterangan)) kolomTitipan.push(x.keterangan);
        const b = ambil(String(x.kdPelanggan), x.nama);
        b.titipan[x.keterangan] = (b.titipan[x.keterangan] ?? 0) + Number(x.jumlah || 0);
    }

    // angsuran pinjaman disetujui yang jatuh di bulan ini (kasbon & sukarela digabung seperti format Excel)
    for (const p of Array.isArray(pinjamanList) ? pinjamanList : []) {
        if (p.status !== "disetujui" || !p.tanggalProses) continue;
        const ke = bulanAwal.diff(bulanPertamaAngsuran(p.tanggalProses), "months") + 1;
        if (ke < 1 || ke > p.lamaAngsuran) continue;
        const jadwal = hitungSimulasi(p.jenis, Number(p.jumlah), p.lamaAngsuran, Number(p.bungaPersen)).jadwal[ke - 1];
        if (!jadwal) continue;
        const b = ambil(String(p.kdPelanggan), p.nama);
        if (p.jenis === "kredit_barang") {
            b.kbPokok += jadwal.pokok;
            b.kbBagiHasil += jadwal.bunga;
            b.kbAngsuran += jadwal.angsuran;
            b.kbSisa += p.lamaAngsuran - ke;
        } else {
            b.kasbon += jadwal.angsuran;
        }
    }

    const baris = [...peta.values()]
        .filter((b) => !kdPelanggan || b.kode === kdPelanggan)
        .map((b) => {
            const totalTitipan = Object.values(b.titipan).reduce((s, n) => s + n, 0);
            const totalPiutang = b.bon + b.pulsa + b.kasbon + b.kbAngsuran + totalTitipan;
            return { ...b, totalPiutang, net: totalPiutang + b.wajib };
        })
        .filter((b) => b.net > 0)
        .sort((a, b) => a.nama.localeCompare(b.nama, "id", { sensitivity: "base" }));

    const data: DataRekapTagihan = {
        bulan,
        judulBulan: `${NAMA_BULAN[bulanAwal.month()]} ${bulanAwal.year()}`,
        belanjaDari: belanjaDari.format("YYYY-MM-DD"),
        belanjaSampai: belanjaSampai.format("YYYY-MM-DD"),
        kolomTitipan,
        baris,
    };

    return (
        <main className="p-5 w-full flex justify-center">
            <LaporanRekapTagihanClient pengaturan={pengaturan.data} data={data} autoPrint={autoPrint} />
        </main>
    );
}
