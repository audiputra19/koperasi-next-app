import { Role } from "@/src/types/auth";
import { HakAkses, HakAksesRole, RoleDiatur } from "@/src/types/pengaturan";

// hak akses bawaan (sebelum diatur di menu Pengaturan → Hak Akses). Admin selalu boleh semua menu.
export const routeAccess: Record<string, Role[]> = {
    "/dashboard": ["Admin", "Pengawas", "Kasir"],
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
};

// menu yang bisa diatur per role (urutan & grup mengikuti sidebar). /settings selalu khusus Admin.
export const DAFTAR_MENU: { path: string; nama: string; grup: string }[] = [
    { path: "/dashboard", nama: "Dashboard", grup: "Umum" },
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
];

export const ROLE_DIATUR: RoleDiatur[] = ["Kasir", "Pengawas", "Anggota"];

const HALAMAN_AWAL_BAWAAN: Record<RoleDiatur, string> = {
    Kasir: "/inputKasir",
    Pengawas: "/laporan",
    Anggota: "/laporan",
};

export const HAK_AKSES_BAWAAN: HakAkses = Object.fromEntries(
    ROLE_DIATUR.map((role) => [role, {
        menu: DAFTAR_MENU.filter((m) => routeAccess[m.path]?.includes(role)).map((m) => m.path),
        halamanAwal: HALAMAN_AWAL_BAWAAN[role],
        satuTab: true,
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
    return Object.fromEntries(ROLE_DIATUR.map((role) => {
        const bawaan = HAK_AKSES_BAWAAN[role];
        const isi = data?.[role] ?? {};
        const menu = Array.isArray(isi.menu) ? isi.menu.filter((p) => pathValid.has(p)) : bawaan.menu;
        const halamanAwal = typeof isi.halamanAwal === "string" && menu.includes(isi.halamanAwal)
            ? isi.halamanAwal
            : (menu.includes(bawaan.halamanAwal) ? bawaan.halamanAwal : menu[0] ?? "/belanja");
        return [role, { menu, halamanAwal, satuTab: typeof isi.satuTab === "boolean" ? isi.satuTab : bawaan.satuTab }];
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
    if (menu === "/settings") return false;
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
