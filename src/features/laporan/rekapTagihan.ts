import { unstable_rethrow } from "next/navigation";
import moment from "moment-timezone";
import { MenuService } from "@/src/features/menu/menu.service";
import { PenjualanService } from "@/src/features/penjualan/penjualan.service";
import { PinjamanService } from "@/src/features/pinjaman/pinjaman.service";
import { SimpananService } from "@/src/features/simpanan/simpanan.service";
import { TitipanDanaService } from "@/src/features/titipanDana/titipanDana.service";
import { bulanPertamaAngsuran, hitungSimulasi } from "@/src/features/pinjaman/simulasi";
import { Pengaturan } from "@/src/types/pengaturan";
import { BarisRekapTagihan, DataRekapTagihan } from "@/src/types/laporan";
import { Pinjaman } from "@/src/types/pinjaman";
import { SaldoSimpanan } from "@/src/types/simpanan";

const TZ = "Asia/Jakarta";
const NAMA_BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];

// Rekap tagihan potong gaji 1 bulan (format Excel "Rekap Tagihan Koperasi ke SKN"), aturan sama dengan Ringkasan anggota:
// bon = belanja kredit tgl reset bulan lalu s/d sehari sebelum tgl reset bulan itu; angsuran pinjaman bulan itu;
// titipan dana & tagihan pulsa bulan itu; simpanan wajib dari Pengaturan;
// simpanan sukarela = setoran di menu Simpanan bertanggal 1 s/d akhir bulan itu (penarikan tidak dihitung).
// Dipakai laporan Rekap Tagihan dan Bon Koperasi (kirim ke payroll) agar angkanya selalu sama.
export async function hitungRekapTagihan(bulan: string, pengaturan: Pengaturan, kdPelanggan = ""): Promise<{ data: DataRekapTagihan; gagal: string[]; pinjaman: Pinjaman[]; saldo: SaldoSimpanan[] }> {
    const bulanAwal = moment.tz(`${bulan}-01`, "YYYY-MM-DD", TZ);

    const tglReset = Number(pengaturan.tanggalResetLimit) || 21;
    const belanjaDari = tglReset === 1 ? bulanAwal.clone() : bulanAwal.clone().subtract(1, "month").date(tglReset);
    const belanjaSampai = tglReset === 1 ? bulanAwal.clone().endOf("month") : bulanAwal.clone().date(tglReset - 1);

    // data yang gagal diambil dihitung 0; pemanggil wajib memeriksa daftar gagal kalau angkanya dipakai memotong gaji
    const gagal: string[] = [];
    const gagalAmbil = <T,>(nama: string, kosong: T) => (error: unknown): T => {
        unstable_rethrow(error); // sesi habis → halaman login
        gagal.push(nama);
        return kosong;
    };

    const [pelangganList, penjualanList, pinjamanList, saldoList, simpananBulan, titipanBulan, pulsaBulan] = await Promise.all([
        MenuService.getDaftarPelanggan().catch(gagalAmbil("data anggota", [])),
        PenjualanService.getDaftarPenjualan(belanjaDari.format("YYYY-MM-DD"), belanjaSampai.format("YYYY-MM-DD")).catch(gagalAmbil("penjualan", [])),
        PinjamanService.getDaftarPinjaman({}).catch(gagalAmbil("pinjaman", [])),
        SimpananService.getSaldoSimpanan().catch(gagalAmbil("simpanan", [])),
        SimpananService.getDaftarSimpanan({ tglDari: bulanAwal.format("YYYY-MM-DD"), tglSampai: bulanAwal.clone().endOf("month").format("YYYY-MM-DD") }).catch(gagalAmbil("simpanan sukarela", [])),
        TitipanDanaService.getTitipanDana(bulan).catch(gagalAmbil("titipan dana", null)),
        TitipanDanaService.getTagihanPulsa(bulan).catch(gagalAmbil("tagihan pulsa", null)),
    ]);

    const daftarPelanggan = Array.isArray(pelangganList) ? pelangganList : [];
    const infoPelanggan = new Map(daftarPelanggan.map((p) => [String(p.kode), p]));
    const punyaSimpanan = new Set((Array.isArray(saldoList) ? saldoList : []).map((s) => String(s.kdPelanggan)));
    const wajibBulanan = Number(pengaturan.simpananWajibBulanan) || 0;

    const peta = new Map<string, BarisRekapTagihan>();
    const ambil = (kode: string, nama?: string, karyawan?: boolean) => {
        let b = peta.get(kode);
        if (!b) {
            const p = infoPelanggan.get(kode);
            b = {
                kode, nama: p?.nama || nama || kode, karyawan: p ? p.sumber !== "umum" : karyawan ?? true,
                bon: 0, pulsa: 0, kasbon: 0, pinjamanSukarela: 0, kbPokok: 0, kbBagiHasil: 0, kbAngsuran: 0, kbSisa: 0, titipan: {}, totalPiutang: 0, sukarela: 0, wajib: 0, net: 0,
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

    // simpanan sukarela: setoran yang dicatat di menu Simpanan bulan itu
    for (const s of Array.isArray(simpananBulan) ? simpananBulan : []) {
        if (s.jenis !== "sukarela" || s.tipe !== "setor") continue;
        ambil(String(s.kdPelanggan), s.nama).sukarela += Number(s.jumlah || 0);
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

    // angsuran pinjaman disetujui yang jatuh di bulan ini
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
        } else if (p.jenis === "sukarela") {
            b.pinjamanSukarela += jadwal.angsuran;
        } else {
            b.kasbon += jadwal.angsuran;
        }
    }

    const baris = [...peta.values()]
        .filter((b) => !kdPelanggan || b.kode === kdPelanggan)
        .map((b) => {
            const totalTitipan = Object.values(b.titipan).reduce((s, n) => s + n, 0);
            const totalPiutang = b.bon + b.pulsa + b.kasbon + b.pinjamanSukarela + b.kbAngsuran + totalTitipan;
            return { ...b, totalPiutang, net: totalPiutang + b.sukarela + b.wajib };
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

    // pinjaman & saldo: data mentah yang sudah diambil, dipakai dashboard agar tidak mengambil dua kali
    return { data, gagal, pinjaman: Array.isArray(pinjamanList) ? pinjamanList : [], saldo: Array.isArray(saldoList) ? saldoList : [] };
}
