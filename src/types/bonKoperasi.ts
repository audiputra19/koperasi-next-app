// isi tabel payroll (koperasi_pot) 1 karyawan: null = tidak ada barisnya di bulan itu
export interface BonPayroll {
    kode: string;
    nama: string;
    jumlah: number | null;
    jumlahLalu: number | null; // bulan sebelumnya, pembanding
}

export interface BulanBonPayroll {
    bulan: string; // YYYY-MM
    bulanLalu: string;
    data: BonPayroll[];
}

// 1 karyawan di halaman Bon Koperasi
export interface BarisBonKoperasi {
    kode: string;
    nama: string;
    rincian: { nama: string; nilai: number }[]; // isi angka Kopsa per jenis potongan
    kopsa: number; // NET Rekap Tagihan, dibulatkan
    payroll: number | null;
    payrollLalu: number | null;
}
