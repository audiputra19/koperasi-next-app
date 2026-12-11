// titipan = Titipan Dana (SPSI, dll). Tagihan Pulsa sejak 2026-12-11 per transaksi (TransaksiPulsa di bawah)
export type JenisPotongan = "titipan";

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

// 1 transaksi tagihan pulsa (format laporan Excel "Tagihan Pulsa <bulan>"): laba = hargaJual - harga
export interface TransaksiPulsa {
    idPulsa: number;
    tanggal: string; // YYYY-MM-DD
    kdPelanggan: string;
    nama: string;
    nomor: string; // ACC: no. HP / ID pelanggan / no. meter
    jenis: string; // pilihan dari Pengaturan (jenisPulsa)
    harga: number; // modal
    hargaJual: number; // dipotong dari gaji
    keterangan: string;
    userBuat: string;
    userUbah: string;
}

// transaksi 1 bulan potongan: dari tanggal reset bulan sebelumnya s/d sehari sebelum tanggal reset bulan itu
export interface BulanTagihanPulsa {
    bulan: string; // YYYY-MM
    dari: string;
    sampai: string;
    data: TransaksiPulsa[];
}
