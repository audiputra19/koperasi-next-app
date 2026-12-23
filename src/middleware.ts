import { NextRequest, NextResponse } from "next/server";
import { bolehBukaMenu, getDefaultRoute } from "./lib/roleAccess";
import { PengaturanService } from "./features/pengaturan/pengaturan.service";
import { COOKIE_TOKEN, decrypt } from "./lib/session";

// const protectedRoutes = [
//     "/dashboard", "/pembelian", "/laporan", "/daftarPelanggan", "/daftarSupplier",
//     "/daftarItem", "/daftarKasir"
// ];
// logo dipakai juga di halaman login; /api/kopsa memeriksa token sendiri (balas 401, bukan pindah halaman)
const publicRoutes = ["/login", "/logo-koperasi", "/api/kopsa"];
const authRoutes = ["/login"];

export default async function middleware(req: NextRequest) {
    const path = req.nextUrl.pathname;
    // const isProtectedRoute = protectedRoutes.some((route) => path.startsWith(route));
    const isProtectedRoute = !publicRoutes.some((route) => path === route || path.startsWith(route + "/"));
    const isAuthRoute = authRoutes.includes(path);

    // token ditolak backend → hapus sesi supaya bisa login ulang
    if (path === "/login" && req.method === "GET" && req.nextUrl.searchParams.get("sesi") === "habis") {
        const keLogin = NextResponse.redirect(new URL("/login?pesan=habis", req.nextUrl));
        keLogin.cookies.delete("session");
        keLogin.cookies.delete(COOKIE_TOKEN);
        return keLogin;
    }

    const cookies = req.cookies.get("session")?.value;
    const session = await decrypt(cookies);

    if(isProtectedRoute && !session?.userId) {
        return NextResponse.redirect(new URL("/login", req.nextUrl));
    }

    if (isAuthRoute && session?.userId) {
        const target = getDefaultRoute(session.role, await PengaturanService.getHakAkses());
        if (target !== path) {
            return NextResponse.redirect(new URL(target, req.nextUrl));
        }
    }

    // hak akses menu per role diatur Admin di Pengaturan → Hak Akses
    if (isProtectedRoute && session?.userId && session.role !== "Admin") {
        const hakAkses = await PengaturanService.getHakAkses();
        if (!bolehBukaMenu(session.role, path, hakAkses)) {
            const target = getDefaultRoute(session.role, hakAkses);
            // halaman awal sendiri juga tidak boleh (mis. semua menu dicabut) → jangan berputar-putar
            if (target === path || !bolehBukaMenu(session.role, target, hakAkses)) {
                return NextResponse.redirect(new URL("/login", req.nextUrl));
            }
            return NextResponse.redirect(new URL(target, req.nextUrl));
        }
    }

    return NextResponse.next();
}

export const config = {
    matcher: ["/((?!_next/static|_next/image|favicon.ico|manifest.webmanifest|.*\\.png$).*)"],
}