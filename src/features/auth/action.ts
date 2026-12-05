"use server";

import { redirect } from "next/navigation";
import { createSession, deleteSession, getSession, headerPengguna } from "../../lib/session";
import bcrypt from "bcryptjs";
import { AuthState, Role, UserData } from "../../types/auth";
import { BASE_URL } from "@/src/lib/apiClient";
import { getDefaultRoute } from "@/src/lib/roleAccess";
import { PengaturanService } from "@/src/features/pengaturan/pengaturan.service";

export async function login(prevState: AuthState | null, formData: FormData): Promise<AuthState> {
    const userId = formData.get("userId");
    const password = formData.get("password");

    if(!userId || !password) {
        return { error: "Semua field harus diisi." }
    }

    let matchedUser: UserData | undefined;

    try {
        const response = await fetch(`${BASE_URL}/auth/user`, {
            method: "POST",
            headers: {
                "Accept": "application/json",
            },
        });

        if (!response.ok) {
            return { error: "Gagal mengambil data autentikasi dari server." };
        }

        const userList: UserData[] = await response.json();

        matchedUser = userList.find((user) => user.id.toString() === userId.toString());

        if(!matchedUser || !matchedUser.password) {
            return { error: "ID atau password salah." };
        }

        const isPasswordValid = await bcrypt.compare(password as string, matchedUser.password);

        if (!isPasswordValid) {
            return { error: "ID atau password salah." };
        }

        await createSession(matchedUser.id.toString(), {
            nama: matchedUser.nama,
            role: matchedUser.role
        });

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

// ambil semua user (id, password ter-hash, role) dari backend, sama seperti login
async function ambilDaftarUser(): Promise<UserData[]> {
    const response = await fetch(`${BASE_URL}/auth/user`, {
        method: "POST",
        headers: { "Accept": "application/json" },
        cache: "no-store",
    });
    if (!response.ok) throw new Error("Gagal mengambil data pengguna.");
    return response.json();
}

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
        const daftarUser = await ambilDaftarUser();
        const user = daftarUser.find((u) => u.id.toString() === session.userId.toString());
        if (!user?.password || !(await bcrypt.compare(passwordLama, user.password))) {
            return { error: "Password lama salah." };
        }

        const hasil = await simpanUser({ kode: session.userId, password: passwordBaru });
        if (hasil.error) return hasil;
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
        const daftarUser = await ambilDaftarUser();
        const user = daftarUser.find((u) => u.id.toString() === kode);

        // jangan sampai tidak ada Admin tersisa
        if (user?.role === "Admin" && role !== "Admin") {
            const jumlahAdmin = daftarUser.filter((u) => u.role === "Admin").length;
            if (jumlahAdmin <= 1) return { error: "Minimal harus ada 1 Admin." };
        }
        // pengguna baru wajib langsung punya password agar bisa login
        if (role !== "Anggota" && !user?.password && !password) {
            return { error: "Password wajib diisi untuk pengguna yang belum punya password." };
        }

        return await simpanUser({ kode, role, password });
    } catch (error) {
        console.error("Simpan pengguna error:", error);
        return { error: "Gagal terhubung ke server." };
    }
}
