import { Role } from "@/src/types/auth";
import { HakAkses, HakAksesRole, RoleDiatur } from "@/src/types/pengaturan";

// hak akses bawaan (sebelum diatur di menu Pengaturan → Hak Akses). Admin selalu boleh semua menu.
export const routeAccess: Record<string, Role[]> = {
    "/dashboard": ["Admin", "Pengawas", "Kasir"],
    // ringkasan simpanan, pinjaman & belanja milik sendiri
    "/ringkasan": ["Admin", "Pengawas", "Kasir", "Anggota"],
    "/laporan": ["Admin", "Pengawas", "Kasir", "Anggota"],
    "/daftarItem": ["Admin", "Kasir", "Pengawas"],
    "/daftarPelanggan": ["Admin", "Kasir", "Anggota"],
    "/daftarSupplier": ["Admin", "Kasir"],
    "/daftarPembelian": ["Admin", "Kasir", "Pengawas"],
    "/daftarSon": ["Admin", "Kasir"],
    "/inputPembelian": ["Admin", "Kasir"],
    "/daftarPenjualan": ["Admin", "Pengawas", "Kasir"],
    "/inputKasir": ["Admin", "Kasir"],
    "/orderBelanja": ["Admin", "Kasir"],
    "/preOrder": ["Admin", "Kasir", "Anggota"],
    "/inputSon": ["Admin", "Kasir"],
    "/belanja": ["Admin", "Kasir", "Pengawas", "Anggota"],
    "/settings": ["Admin"],
    // pinjaman: bawaan semua role bisa mengajukan
    "/kreditBarang": ["Admin", "Pengawas", "Kasir", "Anggota"],
    "/kasbon": ["Admin", "Pengawas", "Kasir", "Anggota"],
    "/sukarela": ["Admin", "Pengawas", "Kasir", "Anggota"],
    // simpanan semua anggota (anggota melihat simpanannya sendiri di Ringkasan)
    "/simpanan": ["Admin", "Pengawas"],
    // titipan dana potong gaji (SPSI, dll) semua anggota; anggota melihat miliknya di Ringkasan
    "/titipanDana": ["Admin", "Pengawas"],
    "/tagihanPulsa": ["Admin", "Pengawas"],
    // total potongan koperasi per karyawan yang dikirim ke payroll (slip gaji)
    "/bonKoperasi": ["Admin", "Pengawas"],
    "/forkis": ["Admin", "Pengawas"],
};

// versi daftar menu & aksi yang bisa diatur. Naikkan saat menambah menu/aksi baru dan beri "sejak" versi itu:
// hak akses yang disimpan dengan versi lebih lama belum mengenal menu/aksi tersebut, jadi memakai bawaannya
// (tanpa ini, menu baru langsung tertutup untuk role yang hak aksesnya sudah pernah disimpan).
export const VERSI_HAK_AKSES = 9;

// menu yang bisa diatur per role (urutan & grup mengikuti sidebar). /settings selalu khusus Admin.
export const DAFTAR_MENU: { path: string; nama: string; grup: string; sejak?: number }[] = [
    { path: "/dashboard", nama: "Dashboard", grup: "Umum" },
    { path: "/ringkasan", nama: "Ringkasan", grup: "Umum", sejak: 3 },
    { path: "/laporan", nama: "Laporan", grup: "Umum" },
    { path: "/daftarPelanggan", nama: "Daftar Pelanggan", grup: "Menu Utama" },
    { path: "/daftarSupplier", nama: "Daftar Supplier", grup: "Menu Utama" },
    { path: "/daftarItem", nama: "Daftar Item", grup: "Menu Utama" },
    { path: "/daftarSon", nama: "Daftar SON", grup: "Persediaan" },
    { path: "/inputSon", nama: "Input SON", grup: "Persediaan" },
    { path: "/daftarPembelian", nama: "Daftar Pembelian", grup: "Pembelian" },
    { path: "/inputPembelian", nama: "Input Pembelian", grup: "Pembelian" },
    { path: "/daftarPenjualan", nama: "Daftar Penjualan", grup: "Penjualan" },
    { path: "/inputKasir", nama: "Input Kasir", grup: "Penjualan" },
    { path: "/orderBelanja", nama: "Order Belanja", grup: "Penjualan" },
    { path: "/preOrder", nama: "Pre Order", grup: "Marketplace" },
    { path: "/belanja", nama: "Belanja", grup: "Marketplace" },
    { path: "/simpanan", nama: "Simpanan Anggota", grup: "Simpanan", sejak: 3 },
    { path: "/titipanDana", nama: "Titipan Dana", grup: "Potongan Gaji", sejak: 4 },
    { path: "/tagihanPulsa", nama: "Tagihan Pulsa", grup: "Potongan Gaji", sejak: 5 },
    { path: "/bonKoperasi", nama: "Bon Koperasi", grup: "Potongan Gaji", sejak: 7 },
    { path: "/forkis", nama: "Forkis", grup: "Potongan Gaji", sejak: 9 },
    { path: "/kreditBarang", nama: "Kredit Barang", grup: "Pinjaman", sejak: 2 },
    { path: "/kasbon", nama: "Kasbon Mingguan", grup: "Pinjaman", sejak: 2 },
    { path: "/sukarela", nama: "Sukarela", grup: "Pinjaman", sejak: 2 },
];

export const ROLE_DIATUR: RoleDiatur[] = ["Kasir", "Pengawas", "Anggota"];

// izin aksi di dalam halaman (tombol tambah/edit/hapus dll). bawaan = perilaku lama yang dulu tertulis di kode.
// Admin selalu boleh. Backend juga menyimpan daftar bawaan yang sama (api-koperasi pengaturanController AKSI_BAWAAN).
// menu: menu yang harus boleh dibuka agar aksi berlaku (beberapa menu = cukup salah satu)
export const DAFTAR_AKSI: { id: string; nama: string; grup: string; menu: string | string[]; bawaan: RoleDiatur[]; sejak?: number }[] = [
    { id: "item.tambah", nama: "Tambah item", grup: "Daftar Item", menu: "/daftarItem", bawaan: ["Kasir"] },
    { id: "item.edit", nama: "Edit item & harga", grup: "Daftar Item", menu: "/daftarItem", bawaan: ["Kasir"] },
    { id: "item.hapus", nama: "Hapus item", grup: "Daftar Item", menu: "/daftarItem", bawaan: ["Kasir"] },
    { id: "supplier.tambah", nama: "Tambah supplier", grup: "Daftar Supplier", menu: "/daftarSupplier", bawaan: ["Kasir"] },
    { id: "supplier.edit", nama: "Edit supplier", grup: "Daftar Supplier", menu: "/daftarSupplier", bawaan: ["Kasir"] },
    { id: "pelanggan.kelola", nama: "Lihat semua pelanggan & ubah limit/kredit", grup: "Daftar Pelanggan", menu: "/daftarPelanggan", bawaan: ["Pengawas"] },
    { id: "penjualan.edit", nama: "Edit penjualan", grup: "Penjualan", menu: "/daftarPenjualan", bawaan: ["Kasir"] },
    { id: "penjualan.hapus", nama: "Hapus penjualan", grup: "Penjualan", menu: "/daftarPenjualan", bawaan: ["Kasir"] },
    { id: "kasir.ubahTanggal", nama: "Ubah tanggal transaksi di Input Kasir", grup: "Penjualan", menu: "/inputKasir", bawaan: [] },
    { id: "kasir.editStok", nama: "Edit stok dari Input Kasir", grup: "Penjualan", menu: "/inputKasir", bawaan: ["Kasir"] },
    { id: "order.proses", nama: "Acc / batalkan order belanja", grup: "Penjualan", menu: "/orderBelanja", bawaan: ["Kasir"] },
    { id: "pembelian.edit", nama: "Edit pembelian", grup: "Pembelian", menu: "/daftarPembelian", bawaan: [] },
    { id: "pembelian.hapus", nama: "Hapus pembelian", grup: "Pembelian", menu: "/daftarPembelian", bawaan: [] },
    { id: "son.edit", nama: "Edit SON", grup: "Persediaan", menu: "/daftarSon", bawaan: [] },
    { id: "son.hapus", nama: "Hapus SON", grup: "Persediaan", menu: "/daftarSon", bawaan: [] },
    { id: "preOrder.kelola", nama: "Buat, ubah, tutup & hapus pre order", grup: "Pre Order", menu: "/preOrder", bawaan: ["Kasir"] },
    { id: "preOrder.proses", nama: "Proses / batalkan pesanan anggota", grup: "Pre Order", menu: "/preOrder", bawaan: ["Kasir"] },
    { id: "preOrder.atasNama", nama: "Input pesanan atas nama anggota", grup: "Pre Order", menu: "/preOrder", bawaan: ["Kasir"] },
    { id: "laporan.kasir", nama: "Laporan Kasir", grup: "Laporan", menu: "/laporan", bawaan: ["Kasir", "Pengawas"] },
    { id: "laporan.rugiLaba", nama: "Laporan Rugi Laba", grup: "Laporan", menu: "/laporan", bawaan: ["Pengawas"] },
    { id: "laporan.pinjaman", nama: "Laporan Pinjaman", grup: "Laporan", menu: "/laporan", bawaan: ["Kasir", "Pengawas", "Anggota"], sejak: 2 },
    { id: "laporan.rekapTagihan", nama: "Laporan Rekap Tagihan Koperasi (potong gaji semua anggota)", grup: "Laporan", menu: "/laporan", bawaan: ["Pengawas"], sejak: 6 },
    { id: "laporan.semuaPelanggan", nama: "Laporan semua pelanggan (bukan hanya milik sendiri)", grup: "Laporan", menu: "/laporan", bawaan: ["Pengawas"] },
    { id: "pinjaman.proses", nama: "Lihat semua pengajuan, setujui / tolak, ubah tanggal acc & cetak", grup: "Pinjaman", menu: ["/kreditBarang","/kasbon", "/sukarela"], bawaan: [], sejak: 2 },
    { id: "kasbon.kelola", nama: "Input kasbon atas nama anggota & edit kasbon anggota", grup: "Pinjaman", menu: "/kasbon", bawaan: [], sejak: 8 },
    { id: "simpanan.kelola", nama: "Input, ubah & hapus simpanan anggota", grup: "Simpanan", menu: "/simpanan", bawaan: [], sejak: 3 },
    { id: "titipan.kelola", nama: "Simpan & hapus titipan dana per bulan", grup: "Potongan Gaji", menu: "/titipanDana", bawaan: [], sejak: 4 },
    { id: "pulsa.kelola", nama: "Catat, ubah & hapus transaksi tagihan pulsa", grup: "Potongan Gaji", menu: "/tagihanPulsa", bawaan: [], sejak: 5 },
    { id: "bon.kirim", nama: "Kirim, ubah & hapus bon koperasi di payroll", grup: "Potongan Gaji", menu: "/bonKoperasi", bawaan: [], sejak: 7 },
    { id: "forkis.kelola", nama: "Tambah, ubah & hapus potongan Forkis di payroll", grup: "Potongan Gaji", menu: "/forkis", bawaan: [], sejak: 9 },
];

// role punya salah satu menu yang dibutuhkan aksi
export const punyaMenuAksi = (menu: string[], aksi: { menu: string | string[] }) => [aksi.menu].flat().some((m) => menu.includes(m));

const HALAMAN_AWAL_BAWAAN: Record<RoleDiatur, string> = {
    Kasir: "/inputKasir",
    Pengawas: "/laporan",
    Anggota: "/ringkasan",
};

export const HAK_AKSES_BAWAAN: HakAkses = Object.fromEntries(
    ROLE_DIATUR.map((role) => [role, {
        menu: DAFTAR_MENU.filter((m) => routeAccess[m.path]?.includes(role)).map((m) => m.path),
        halamanAwal: HALAMAN_AWAL_BAWAAN[role],
        satuTab: true,
        aksi: DAFTAR_AKSI.filter((a) => a.bawaan.includes(role)).map((a) => a.id),
        versi: VERSI_HAK_AKSES,
    }])
) as HakAkses;

// isi JSON dari pengaturan → hak akses lengkap (yang kosong/rusak memakai bawaan)
export function bacaHakAkses(json?: string | null): HakAkses {
    let data: Partial<Record<RoleDiatur, Partial<HakAksesRole>>> = {};
    try {
        if (json) data = JSON.parse(json);
    } catch {
        data = {};
    }
    const pathValid = new Set(DAFTAR_MENU.map((m) => m.path));
    const aksiValid = new Set(DAFTAR_AKSI.map((a) => a.id));
    return Object.fromEntries(ROLE_DIATUR.map((role) => {
        const bawaan = HAK_AKSES_BAWAAN[role];
        // Anggota tidak diatur menu & izin aksinya (selalu bawaan), agar tidak salah centang
        const isi: Partial<HakAksesRole> = role === "Anggota"
            ? { halamanAwal: data?.[role]?.halamanAwal, satuTab: data?.[role]?.satuTab }
            : data?.[role] ?? {};
        // menu/aksi yang lebih baru dari versi tersimpan belum pernah diatur → ikut bawaan
        const versi = typeof isi.versi === "number" ? isi.versi : 1;
        const menuBaru = DAFTAR_MENU.filter((m) => (m.sejak ?? 1) > versi && bawaan.menu.includes(m.path)).map((m) => m.path);
        const aksiBaru = DAFTAR_AKSI.filter((a) => (a.sejak ?? 1) > versi && bawaan.aksi.includes(a.id)).map((a) => a.id);
        const menu = Array.isArray(isi.menu) ? [...isi.menu.filter((p) => pathValid.has(p)), ...menuBaru] : bawaan.menu;
        const halamanAwal = typeof isi.halamanAwal === "string" && menu.includes(isi.halamanAwal)
            ? isi.halamanAwal
            : (menu.includes(bawaan.halamanAwal) ? bawaan.halamanAwal : menu[0] ?? "/belanja");
        // data lama (sebelum ada izin aksi) memakai aksi bawaan
        const aksi = Array.isArray(isi.aksi) ? [...isi.aksi.filter((a) => aksiValid.has(a)), ...aksiBaru] : bawaan.aksi;
        return [role, { menu: [...new Set(menu)], halamanAwal, satuTab: typeof isi.satuTab === "boolean" ? isi.satuTab : bawaan.satuTab, aksi: [...new Set(aksi)], versi: VERSI_HAK_AKSES }];
    })) as HakAkses;
}

// path halaman → menu yang mengaturnya (mis. /inputKasir?id=.. atau /daftarItem/x)
export function cariMenu(path: string): string | undefined {
    return Object.keys(routeAccess).find((route) => path === route || path.startsWith(route + "/"));
}

export function bolehBukaMenu(role: Role | string | undefined, path: string, hakAkses: HakAkses = HAK_AKSES_BAWAAN): boolean {
    if (!role) return false;
    const menu = cariMenu(path) ?? path;
    if (role === "Admin") return true;
    if (menu === "/settings") return true; // selain Admin hanya bagian Akun Saya (dibatasi di halamannya)
    if (!DAFTAR_MENU.some((m) => m.path === menu)) return true; // halaman yang tidak diatur (mis. /struk)
    return hakAkses[role as RoleDiatur]?.menu.includes(menu) ?? false;
}

export function getDefaultRoute(role?: Role, hakAkses: HakAkses = HAK_AKSES_BAWAAN): string {
    if (!role) return "/login";
    if (role === "Admin") return "/dashboard";
    return hakAkses[role as RoleDiatur]?.halamanAwal ?? "/login";
}

export function isRouteAllowed(path: string, role: Role, hakAkses: HakAkses = HAK_AKSES_BAWAAN): boolean {
    return bolehBukaMenu(role, path, hakAkses);
}

// izin aksi di dalam halaman (Pengaturan → Hak Akses). Admin selalu boleh.
export function bolehAksi(role: Role | string | undefined, aksi: string, hakAkses: HakAkses = HAK_AKSES_BAWAAN): boolean {
    if (!role) return false;
    if (role === "Admin") return true;
    return hakAkses[role as RoleDiatur]?.aksi.includes(aksi) ?? false;
}
