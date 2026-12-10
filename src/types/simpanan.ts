export type JenisSimpanan = "pokok" | "wajib" | "sukarela";
export type TipeSimpanan = "setor" | "tarik";

// 1 baris riwayat: setor / tarik 1 anggota untuk 1 jenis simpanan
export interface Simpanan {
    idSimpanan: number;
    noSimpanan: string;
    tanggal: string;
    kdPelanggan: string;
    nama: string;
    jenis: JenisSimpanan;
    tipe: TipeSimpanan;
    jumlah: number;
    keterangan: string;
    userBuat: string | null;
    tanggalBuat: string | null;
    userUbah: string | null;
    tanggalUbah: string | null;
}

// saldo per anggota (setor - tarik)
export interface SaldoSimpanan {
    kdPelanggan: string;
    nama: string;
    pokok: number;
    wajib: number;
    sukarela: number;
    total: number;
    terakhir: string | null;
}

export interface SimpananPayload {
    tanggal: string; // YYYY-MM-DD
    jenis: JenisSimpanan;
    tipe: TipeSimpanan;
    keterangan: string;
    items: { kdPelanggan: string; nama: string; jumlah: number }[];
}

export interface UbahSimpananPayload {
    idSimpanan: number;
    tanggal: string; // YYYY-MM-DD
    jumlah: number;
    keterangan: string;
}
