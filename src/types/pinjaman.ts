export type JenisPinjaman = "simpan_pinjam" | "kredit_barang";

export type StatusPinjaman = "menunggu" | "disetujui" | "ditolak" | "batal";

export interface Pinjaman {
    idPinjaman: number;
    noPinjaman: string;
    jenis: JenisPinjaman;
    tanggal: string;
    kdPelanggan: string;
    nama: string;
    statusKaryawan: string;
    divisi: string;
    tahunMasuk: string;
    jumlah: number;
    lamaAngsuran: number;
    bungaPersen: number;
    angsuranPokok: number;
    bungaPerBulan: number;
    angsuranPerBulan: number;
    totalBunga: number;
    totalBayar: number;
    keterangan: string;
    status: StatusPinjaman;
    userBuat: string | null;
    userProses: string | null;
    tanggalProses: string | null;
    catatanProses: string | null;
    tanggalUbah: string | null;
    // tanda tangan digital (data URL PNG), hanya terisi saat mengambil 1 pengajuan
    ttdPengaju: string | null;
    ttdPenyetuju: string | null;
}

export interface DataKaryawan {
    statusKaryawan: string;
    divisi: string;
    tahunMasuk: string;
}

export interface PinjamanPayload {
    jenis: JenisPinjaman;
    statusKaryawan: string;
    divisi: string;
    tahunMasuk: string;
    jumlah: number;
    lamaAngsuran: number;
    keterangan: string;
    ttdPengaju: string;
}

export interface BarisSimulasi {
    bulanKe: number;
    pokok: number;
    bunga: number;
    angsuran: number;
    sisa: number;
}
