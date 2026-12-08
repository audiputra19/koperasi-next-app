import { BarisSimulasi, JenisPinjaman } from "@/src/types/pinjaman";

// Rumus yang sama ada di backend (api-koperasi controllers/pinjamanController.ts) — kalau mengubah bunga, ubah keduanya.
// Bagi hasil flat per bulan = persen × jumlah pinjaman, sama setiap bulan.
export const MAKS_LAMA_ANGSURAN = 12;

export const INFO_JENIS: Record<JenisPinjaman, { nama: string; path: string; keteranganBunga: string }> = {
    simpan_pinjam: {
        nama: "Simpan Pinjam",
        path: "/simpanPinjam",
        keteranganBunga: "Bagi hasil flat per bulan: 2,5% (1–4 bulan), 2,75% (5–8 bulan), 3% (9–12 bulan).",
    },
    kredit_barang: {
        nama: "Kredit Barang",
        path: "/kreditBarang",
        keteranganBunga: "Bagi hasil flat 2,25% per bulan.",
    },
};

export function bungaPinjaman(jenis: JenisPinjaman, lamaAngsuran: number) {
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
