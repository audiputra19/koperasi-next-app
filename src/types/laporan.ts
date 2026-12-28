export interface DataLaporan {
    idTransaksi: string;
    tanggal: string;
    kdPelanggan: number;
    namaPelanggan: string;
    total: number;
    userBuat: string;
    userUbah: string;
    metode: number;
}

export interface DataLaporanPembelian {
    idTransaksi: string;
    tanggal: string;
    kdSupplier: number;
    namaSupplier: string;
    total: number;
    userBuat: string;
    userUbah: string;
    metode: number;
}
// 1 baris laporan Rekap Tagihan Koperasi (potong gaji 1 anggota di 1 bulan), format Excel "Rekap Tagihan Koperasi ke SKN"
export interface BarisRekapTagihan {
    kode: string;
    nama: string;
    karyawan: boolean; // false = pelanggan umum (PT, BP, dll), dihitung terpisah
    bon: number; // belanja kredit periode tanggal reset
    pulsa: number;
    kasbon: number; // angsuran kasbon bulan itu
    pinjamanSukarela: number; // angsuran pinjaman sukarela bulan itu
    kbPokok: number; // kredit barang: angsuran pokok
    kbBagiHasil: number;
    kbAngsuran: number; // pokok + bagi hasil
    kbSisa: number; // sisa kali angsuran sesudah bulan itu
    titipan: Record<string, number>; // per nama titipan (SPSI, dll)
    totalPiutang: number;
    sukarela: number; // setoran simpanan sukarela bertanggal bulan itu (menu Simpanan)
    wajib: number; // simpanan wajib
    net: number;
}

export interface DataRekapTagihan {
    bulan: string; // YYYY-MM
    judulBulan: string; // "Desember 2026"
    belanjaDari: string; // YYYY-MM-DD
    belanjaSampai: string;
    kolomTitipan: string[];
    baris: BarisRekapTagihan[];
}
