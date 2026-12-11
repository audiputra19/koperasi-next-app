// Simpan Pinjam (simpan_pinjam) sudah dihapus dari sistem; datanya disembunyikan backend
export type JenisPinjaman = "kredit_barang" | "kasbon" | "sukarela";

// lunas = dilunasi lewat top up pinjaman baru (lunas karena angsuran habis tetap "disetujui", dihitung dari tanggal)
export type StatusPinjaman = "menunggu" | "disetujui" | "ditolak" | "batal" | "lunas";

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
    // top up: pinjaman lama yang dilunasi, sisa pokoknya dipotong dari pencairan (diterima = jumlah - sisa)
    idTopup: number | null;
    noTopup: string | null;
    sisaPokokTopup: number;
    diterima: number;
    // pinjaman ini dilunasi oleh top up (no. pinjaman baru)
    lunasOleh: string | null;
    tanggalLunas: string | null;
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
    idTopup: number | null;
}

export interface BarisSimulasi {
    bulanKe: number;
    pokok: number;
    bunga: number;
    angsuran: number;
    sisa: number;
}
