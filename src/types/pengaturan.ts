export interface Pengaturan {
    namaKoperasi: string;
    alamat: string;
    telepon1: string;
    telepon2: string;
    pesanStruk: string;
    ukuranStruk: "58" | "80" | string;
    tanggalResetLimit: string;
    metodeDefault: "1" | "2" | "3" | string;
    batasEditHari: string; // "" = tanpa batas, "0" = hari ini, N hari (selain Admin)
    hariKedaluwarsa: string;
    belanjaBuka: "0" | "1" | string;
    pesanTutup: string;
    jamBuka: string; // "HH:mm" atau ""
    jamTutup: string;
    hakAkses: string; // JSON HakAkses, "" = bawaan
    satuTabAdmin: "0" | "1" | string; // Admin dibatasi 1 tab
    daftarSatuan: string; // pilihan satuan item, dipisah koma
    metodeAktif: string; // metode kasir yang bisa dipilih ("1,2,3")
    metodePembelianAktif: string; // metode pembelian yang bisa dipilih ("1,2")
    pinjamanTutup: string; // jenis pinjaman yang ditutup sementara, dipisah koma ("" = semua buka)
    pesanTutupPinjaman: string;
    batasKasbonAnggota: string; // kasbon di atas nilai ini harus lewat petugas (rupiah), "" = tanpa batas
    simpananWajibBulanan: string; // simpanan wajib dipotong dari gaji tiap bulan (rupiah), "" = belum diatur
    jenisPulsa: string; // pilihan jenis di Tagihan Pulsa, dipisah koma
    // penanda tangan laporan Rekap Tagihan Koperasi (nama kosong = garis untuk ditulis tangan)
    ttdKoperasiNama: string;
    ttdKoperasiJabatan: string;
    ttdHrdNama: string;
    ttdHrdJabatan: string;
}

export type RoleDiatur = "Kasir" | "Pengawas" | "Anggota";

export interface HakAksesRole {
    menu: string[];       // path menu yang boleh dibuka
    halamanAwal: string;  // tujuan setelah login
    satuTab: boolean;     // aplikasi hanya boleh terbuka di 1 tab
    aksi: string[];       // izin aksi (lihat DAFTAR_AKSI di lib/roleAccess)
    versi?: number;       // VERSI_HAK_AKSES saat disimpan (menu/aksi yang lebih baru memakai bawaan)
}

export type HakAkses = Record<RoleDiatur, HakAksesRole>;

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
    batasEditHari: "",
    hariKedaluwarsa: "7",
    belanjaBuka: "1",
    pesanTutup: "",
    jamBuka: "",
    jamTutup: "",
    hakAkses: "",
    satuTabAdmin: "1",
    daftarSatuan: "pcs,pack,kg,liter,dus,sachet",
    metodeAktif: "1,2,3",
    metodePembelianAktif: "1,2",
    pinjamanTutup: "",
    pesanTutupPinjaman: "",
    batasKasbonAnggota: "100000",
    simpananWajibBulanan: "",
    jenisPulsa: "Pulsa / Data,Token Listrik,Tag. HP,Tag. Wifi,Tag. Internet",
    ttdKoperasiNama: "",
    ttdKoperasiJabatan: "Ka. Koperasi",
    ttdHrdNama: "",
    ttdHrdJabatan: "Ka. HRD",
};

export interface LogAktivitas {
    id: number;
    waktu: string;
    pengguna: string | null;
    role: string | null;
    modul: string;
    aksi: string;
    referensi: string | null;
    keterangan: string | null;
}
