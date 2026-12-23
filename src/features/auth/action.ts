"use server";

import { redirect } from "next/navigation";
import { createSession, deleteSession, getSession, headerPengguna } from "../../lib/session";
import bcrypt from "bcryptjs";
import { decodeJwt } from "jose";
import { AuthState, Role, UserData } from "../../types/auth";
import { BASE_URL } from "@/src/lib/apiClient";
import { getDefaultRoute } from "@/src/lib/roleAccess";
import { PengaturanService } from "@/src/features/pengaturan/pengaturan.service";
import { MenuService } from "@/src/features/menu/menu.service";

// password dicek backend, yang mengembalikan token login. null = ID atau password salah
async function masukKeServer(id: string, password: string): Promise<{ user: UserData; token?: string } | null> {
    const response = await fetch(`${BASE_URL}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Accept": "application/json" },
        body: JSON.stringify({ idAdmin: id, password }),
        cache: "no-store",
    });
    if (response.ok) {
        const token: string = (await response.json()).data.token;
        const isi = decodeJwt(token) as unknown as UserData;
        return { user: { id: isi.id, nama: isi.nama, role: isi.role }, token };
    }
    if (response.status === 401 || response.status === 404) return null;
    if (response.status !== 400) throw new Error(`Login gagal: ${response.status}`);

    // SEMENTARA: backend lama tanpa JWT_SECRET membalas 400 → cara login lama. Hapus setelah backend baru terpasang.
    const lama = await fetch(`${BASE_URL}/auth/user`, { method: "POST", headers: { "Accept": "application/json" }, cache: "no-store" });
    if (!lama.ok) throw new Error("Gagal mengambil data autentikasi dari server.");
    const user = ((await lama.json()) as UserData[]).find((u) => u.id.toString() === id);
    if (!user?.password || !(await bcrypt.compare(password, user.password))) return null;
    return { user };
}

export async function login(prevState: AuthState | null, formData: FormData): Promise<AuthState> {
    const userId = formData.get("userId");
    const password = formData.get("password");

    if(!userId || !password) {
        return { error: "Semua field harus diisi." }
    }

    let matchedUser: UserData;

    try {
        const hasil = await masukKeServer(userId.toString(), password.toString());
        if (!hasil) return { error: "ID atau password salah." };
        matchedUser = hasil.user;

        await createSession(matchedUser.id.toString(), {
            nama: matchedUser.nama,
            role: matchedUser.role
        }, hasil.token);

    } catch (error) {
        console.error("External API Auth Error:", error);
        return { error: "Gagal terhubung ke server." };
    }

    const hakAkses = await PengaturanService.getHakAkses();
    return { success: "Login berhasil.", redirectTo: getDefaultRoute(matchedUser.role as Role, hakAkses) };
}

export async function logout(prevState: AuthState, formData: FormData): Promise<AuthState> {
    try {
        await deleteSession();
    } catch (error) {
        console.error("Gagal logout:", error);
        return { error: "Gagal melakukan logout." }
    }

    redirect('/login');
}

const DAFTAR_PERAN: Role[] = ["Admin", "Kasir", "Pengawas", "Anggota"];

// simpan password/role lewat endpoint pelanggan (tanpa data pelanggan → hanya tabel users yang diubah)
async function simpanUser(payload: { kode: string; role?: string; password?: string }): Promise<AuthState> {
    const response = await fetch(`${BASE_URL}/input-pelanggan`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Accept": "application/json", ...(await headerPengguna()) },
        body: JSON.stringify(payload),
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) return { error: result.message || "Gagal menyimpan perubahan." };
    return { success: true };
}

// password sendiri diganti → token lama tidak berlaku, ambil token baru supaya tidak perlu login ulang
export async function perbaruiSesi(password: string): Promise<void> {
    const session = await getSession();
    if (!session) return;
    const hasil = await masukKeServer(session.userId, password).catch(() => null);
    if (hasil) await createSession(session.userId, { nama: hasil.user.nama, role: hasil.user.role }, hasil.token);
}

// halaman Pengaturan → Akun Saya: ganti password sendiri, wajib password lama
export async function gantiPassword(prevState: AuthState, formData: FormData): Promise<AuthState> {
    const session = await getSession();
    if (!session?.userId) return { error: "Sesi tidak valid, silakan login ulang." };

    const passwordLama = String(formData.get("passwordLama") ?? "");
    const passwordBaru = String(formData.get("passwordBaru") ?? "");
    const ulangiPassword = String(formData.get("ulangiPassword") ?? "");

    if (!passwordLama || !passwordBaru || !ulangiPassword) return { error: "Semua kolom password wajib diisi." };
    if (passwordBaru.length < 6) return { error: "Password baru minimal 6 karakter." };
    if (passwordBaru !== ulangiPassword) return { error: "Ulangi password baru tidak sama." };
    if (passwordBaru === passwordLama) return { error: "Password baru tidak boleh sama dengan password lama." };

    try {
        if (!(await masukKeServer(session.userId, passwordLama))) return { error: "Password lama salah." };

        const hasil = await simpanUser({ kode: session.userId, password: passwordBaru });
        if (hasil.error) return hasil;
        await perbaruiSesi(passwordBaru);
    } catch (error) {
        console.error("Ganti password error:", error);
        return { error: "Gagal terhubung ke server." };
    }

    return { success: "Password berhasil diganti." };
}

// halaman Pengaturan → Pengguna & Peran (khusus Admin): tambah pengguna, ubah peran, reset password, cabut akses
export async function simpanPengguna(data: { kode: string; role: string; password?: string }): Promise<AuthState> {
    const session = await getSession();
    if (session?.role !== "Admin") return { error: "Hanya Admin yang bisa mengatur pengguna." };

    const kode = String(data.kode ?? "").trim();
    const role = data.role as Role;
    const password = data.password?.trim() || undefined;

    if (!kode) return { error: "Pilih karyawan terlebih dahulu." };
    if (!DAFTAR_PERAN.includes(role)) return { error: "Peran tidak valid." };
    if (password && password.length < 6) return { error: "Password minimal 6 karakter." };
    if (kode === String(session.userId) && role !== "Admin") {
        return { error: "Anda tidak bisa mengubah peran akun sendiri." };
    }

    try {
        const daftarUser = await MenuService.getDaftarPelanggan();
        const user = daftarUser.find((u) => u.sumber === "karyawan" && String(u.kode) === kode);

        // jangan sampai tidak ada Admin tersisa
        if (user?.role === "Admin" && role !== "Admin") {
            const jumlahAdmin = daftarUser.filter((u) => u.role === "Admin").length;
            if (jumlahAdmin <= 1) return { error: "Minimal harus ada 1 Admin." };
        }
        // pengguna baru wajib langsung punya password agar bisa login
        if (role !== "Anggota" && !Number(user?.hasPassword) && !password) {
            return { error: "Password wajib diisi untuk pengguna yang belum punya password." };
        }

        const hasil = await simpanUser({ kode, role, password });
        if (!hasil.error && password && kode === String(session.userId)) await perbaruiSesi(password);
        return hasil;
    } catch (error) {
        console.error("Simpan pengguna error:", error);
        return { error: "Gagal terhubung ke server." };
    }
}
