// titipan = Titipan Dana (SPSI, dll), pulsa = Tagihan Pulsa; aturan & bentuk data sama, tabel terpisah
export type JenisPotongan = "titipan" | "pulsa";

// 1 baris titipan dana: potongan gaji 1 anggota untuk 1 titipan (mis. SPSI) di 1 bulan
export interface TitipanDana {
    kdPelanggan: string;
    nama: string;
    keterangan: string;
    jumlah: number;
}

// isi 1 bulan. tersimpan false = bulan belum disimpan, data diambil dari bulanSumber (bulan tersimpan terakhir sebelumnya)
export interface BulanTitipanDana {
    bulan: string; // YYYY-MM
    tersimpan: boolean;
    bulanSumber: string | null;
    userUbah: string | null;
    tanggalUbah: string | null;
    data: TitipanDana[];
}
