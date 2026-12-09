import { BarisSimulasi, JenisPinjaman, Pinjaman } from "@/src/types/pinjaman";
import moment from "moment-timezone";

// Rumus yang sama ada di backend (api-koperasi controllers/pinjamanController.ts) — kalau mengubah bunga, ubah keduanya.
// Bagi hasil flat per bulan = persen × jumlah pinjaman, sama setiap bulan.
export const MAKS_LAMA_ANGSURAN = 12;

// Aturan per jenis — sama dengan JENIS_PINJAMAN di backend, kalau mengubah ubah keduanya.
// maksBerjalan: menunggu + disetujui belum lunas; topup: saat penuh boleh top up pinjaman ≥ 50%;
// sederhana: formulir hanya jumlah, keterangan (+ lama) tanpa data karyawan & syarat; ttdPemohon: tanda tangan pemohon wajib; mingguan: kasbon 1x per minggu.
export type InfoJenis = {
    nama: string; path: string; keteranganBunga: string;
    maksJumlah: number; maksLama: number; maksBerjalan: number;
    topup: boolean; sederhana: boolean; ttdPemohon: boolean; mingguan: boolean; tanpaBagiHasil: boolean;
};
export const INFO_JENIS: Record<JenisPinjaman, InfoJenis> = {
    simpan_pinjam: {
        nama: "Simpan Pinjam",
        path: "/simpanPinjam",
        keteranganBunga: "Bagi hasil flat per bulan: 2,5% (1–4 bulan), 2,75% (5–8 bulan), 3% (9–12 bulan). Maksimal Rp 10.000.000.",
        maksJumlah: 10_000_000, maksLama: 12, maksBerjalan: 2, topup: true, sederhana: false, ttdPemohon: true, mingguan: false, tanpaBagiHasil: false,
    },
    kredit_barang: {
        nama: "Kredit Barang",
        path: "/kreditBarang",
        keteranganBunga: "Bagi hasil flat 2,25% per bulan. Maksimal Rp 10.000.000.",
        maksJumlah: 10_000_000, maksLama: 12, maksBerjalan: 2, topup: true, sederhana: false, ttdPemohon: true, mingguan: false, tanpaBagiHasil: false,
    },
    kasbon: {
        nama: "Kasbon Mingguan",
        path: "/kasbon",
        keteranganBunga: "Tanpa bagi hasil. Maksimal Rp 200.000, sekali per minggu, diajukan Senin – Kamis.",
        maksJumlah: 200_000, maksLama: 1, maksBerjalan: Infinity, topup: false, sederhana: true, ttdPemohon: false, mingguan: true, tanpaBagiHasil: true,
    },
    sukarela: {
        nama: "Sukarela",
        path: "/sukarela",
        keteranganBunga: "Tanpa bagi hasil. Maksimal Rp 3.000.000, angsuran 1–5 bulan, 1 pinjaman sampai lunas.",
        maksJumlah: 3_000_000, maksLama: 5, maksBerjalan: 1, topup: false, sederhana: true, ttdPemohon: true, mingguan: false, tanpaBagiHasil: true,
    },
};

// kasbon: hari terakhir pengajuan dalam seminggu (1 = Senin). Admin s/d Jumat, lainnya s/d Kamis.
export const hariKasbonTerakhir = (role?: string) => (role === "Admin" ? 5 : 4);

export function bungaPinjaman(jenis: JenisPinjaman, lamaAngsuran: number) {
    if (INFO_JENIS[jenis].tanpaBagiHasil) return 0;
    if (jenis === "kredit_barang") return 2.25;
    if (lamaAngsuran <= 4) return 2.5;
    if (lamaAngsuran <= 8) return 2.75;
    return 3;
}

// angsuran pokok dibulatkan ke rupiah; selisih pembulatan masuk ke angsuran terakhir sehingga sisa tepat 0 (lunas)
// bungaTersimpan: pengajuan yang sudah disimpan memakai persen bagi hasil saat diajukan
export function hitungSimulasi(jenis: JenisPinjaman, jumlah: number, lamaAngsuran: number, bungaTersimpan?: number) {
    const bungaPersen = bungaTersimpan ?? bungaPinjaman(jenis, lamaAngsuran);
    const angsuranPokok = Math.round(jumlah / lamaAngsuran);
    const bungaPerBulan = Math.round(jumlah * bungaPersen / 100);
    const totalBunga = bungaPerBulan * lamaAngsuran;

    const jadwal: BarisSimulasi[] = [];
    let sisa = jumlah;
    for (let bulanKe = 1; bulanKe <= lamaAngsuran; bulanKe++) {
        const pokok = bulanKe === lamaAngsuran ? sisa : angsuranPokok;
        sisa -= pokok;
        jadwal.push({ bulanKe, pokok, bunga: bungaPerBulan, angsuran: pokok + bungaPerBulan, sisa });
    }

    return {
        bungaPersen,
        angsuranPokok,
        bungaPerBulan,
        angsuranPerBulan: angsuranPokok + bungaPerBulan,
        totalBunga,
        totalBayar: jumlah + totalBunga,
        jadwal,
    };
}

export const formatRupiah = (n: number) => `Rp ${Math.round(n).toLocaleString("id-ID")}`;

export const formatPersen = (n: number) => `${n.toLocaleString("id-ID")}%`;

// terbilang rupiah untuk formulir cetak (mis. "satu juta lima ratus ribu rupiah")
export function terbilang(n: number): string {
    const satuan = ["", "satu", "dua", "tiga", "empat", "lima", "enam", "tujuh", "delapan", "sembilan", "sepuluh", "sebelas"];
    const ubah = (x: number): string => {
        if (x < 12) return satuan[x];
        if (x < 20) return `${ubah(x - 10)} belas`;
        if (x < 100) return `${ubah(Math.floor(x / 10))} puluh ${ubah(x % 10)}`;
        if (x < 200) return `seratus ${ubah(x - 100)}`;
        if (x < 1000) return `${ubah(Math.floor(x / 100))} ratus ${ubah(x % 100)}`;
        if (x < 2000) return `seribu ${ubah(x - 1000)}`;
        if (x < 1_000_000) return `${ubah(Math.floor(x / 1000))} ribu ${ubah(x % 1000)}`;
        if (x < 1_000_000_000) return `${ubah(Math.floor(x / 1_000_000))} juta ${ubah(x % 1_000_000)}`;
        return `${ubah(Math.floor(x / 1_000_000_000))} miliar ${ubah(x % 1_000_000_000)}`;
    };
    const hasil = ubah(Math.round(n)).replace(/\s+/g, " ").trim();
    return hasil ? `${hasil} rupiah` : "nol rupiah";
}

// ===== jadwal & aturan pinjaman berjalan (sama dengan backend pinjamanController) =====
// Tanggal acc tgl 1-20 → angsuran pertama bulan itu, tgl 21+ → bulan berikutnya.
// Angsuran bulan X dianggap terbayar mulai tanggal 21 bulan X (potong gaji periode 21-20).
export const MAKS_PINJAMAN_BERJALAN = 2;
const TANGGAL_POTONG = 21;

const NAMA_BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];

// awal bulan angsuran pertama (zona Asia/Jakarta)
export function bulanPertamaAngsuran(tanggalAcc: string | Date) {
    const m = moment(tanggalAcc).tz("Asia/Jakarta");
    const awal = m.clone().startOf("month");
    return m.date() < TANGGAL_POTONG ? awal : awal.add(1, "month");
}

// "Desember 2026" untuk angsuran ke-n (1 = pertama)
export function namaBulanAngsuran(bulanPertama: moment.Moment, ke: number) {
    const m = bulanPertama.clone().add(ke - 1, "month");
    return `${NAMA_BULAN[m.month()]} ${m.year()}`;
}

export function progresPinjaman(p: Pinjaman, pada: moment.Moment = moment().tz("Asia/Jakarta")) {
    if (p.status === "lunas") return { terbayar: p.lamaAngsuran, sisaPokok: 0, lunas: true };
    if (p.status !== "disetujui" || !p.tanggalProses) return { terbayar: 0, sisaPokok: p.jumlah, lunas: false };
    const awal = bulanPertamaAngsuran(p.tanggalProses);
    let terbayar = 0;
    for (let k = 0; k < p.lamaAngsuran; k++) {
        const jatuh = awal.clone().add(k, "month").date(TANGGAL_POTONG).startOf("day");
        if (!pada.isBefore(jatuh)) terbayar++;
    }
    const sisaPokok = terbayar >= p.lamaAngsuran ? 0 : p.jumlah - Math.round(p.jumlah / p.lamaAngsuran) * terbayar;
    return { terbayar, sisaPokok, lunas: terbayar >= p.lamaAngsuran };
}

// pinjaman yang masih dihitung berjalan: menunggu, atau disetujui & angsuran belum habis
export const pinjamanBerjalan = (p: Pinjaman) => p.status === "menunggu" || (p.status === "disetujui" && !progresPinjaman(p).lunas);

// status yang ditampilkan (disetujui yang angsurannya habis = Lunas)
export function statusTampil(p: Pinjaman): { kunci: string; label: string } {
    if (p.status === "lunas") return { kunci: "lunas", label: "Lunas (Top Up)" };
    if (p.status === "disetujui" && progresPinjaman(p).lunas) return { kunci: "lunas", label: "Lunas" };
    const label: Record<string, string> = { menunggu: "Menunggu", disetujui: "Disetujui", ditolak: "Ditolak", batal: "Dibatalkan" };
    return { kunci: p.status, label: label[p.status] ?? p.status };
}
