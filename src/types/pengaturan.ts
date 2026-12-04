export interface Pengaturan {
    namaKoperasi: string;
    alamat: string;
    telepon1: string;
    telepon2: string;
    pesanStruk: string;
    ukuranStruk: "58" | "80" | string;
    tanggalResetLimit: string;
    metodeDefault: "1" | "2" | "3" | string;
}

export interface PengaturanResponse {
    data: Pengaturan;
    terakhirDiubah: { userUbah: string | null; tanggalUbah: string | null } | null;
}

// dipakai kalau backend belum diperbarui / gagal diakses (= isi lama yang tertulis di kode)
export const PENGATURAN_BAWAAN: Pengaturan = {
    namaKoperasi: "KOPERASI KONSUMEN KARYAWAN SARANDI KARYA NUGRAHA",
    alamat: "KOMPLEK SENTRIS BLOK E NO 8",
    telepon1: "0266-218444",
    telepon2: "0266-218555",
    pesanStruk: "Terima kasih atas kunjungan Anda",
    ukuranStruk: "80",
    tanggalResetLimit: "21",
    metodeDefault: "2",
};
