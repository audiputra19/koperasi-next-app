"use server";

import { BASE_URL } from "@/src/lib/apiClient";
import { getSession, headerPengguna } from "@/src/lib/session";
import { Pengaturan } from "@/src/types/pengaturan";
import { PengaturanService } from "./pengaturan.service";

export async function simpanPengaturan(pengaturan: Partial<Pengaturan>): Promise<{ success?: string; error?: string }> {
    const session = await getSession();
    if (session?.role !== "Admin") return { error: "Hanya Admin yang bisa mengubah pengaturan." };

    try {
        const response = await fetch(`${BASE_URL}/input-pengaturan`, {
            method: "POST",
            headers: { "Content-Type": "application/json", "Accept": "application/json", ...(await headerPengguna(session)) },
            body: JSON.stringify({ pengaturan, userUbah: session.nama }),
            signal: AbortSignal.timeout(20000),
        });
        const result = await response.json().catch(() => ({}));
        if (!response.ok) {
            return {
                error: response.status === 404
                    ? "Server belum mendukung pengaturan ini. Pastikan backend terbaru sudah dipasang."
                    : result.message || "Gagal menyimpan pengaturan.",
            };
        }
        // hak akses yang tersimpan di memori server ini langsung diperbarui
        PengaturanService.hapusCacheHakAkses();
        return { success: result.message || "Pengaturan berhasil disimpan." };
    } catch (error) {
        console.error("Simpan pengaturan error:", error);
        return { error: "Gagal terhubung ke server. Periksa koneksi lalu coba lagi." };
    }
}

// logo koperasi (data URL kecil hasil kompres di browser), "" = kembali ke logo bawaan
export async function simpanLogo(logo: string): Promise<{ success?: string; error?: string }> {
    const session = await getSession();
    if (session?.role !== "Admin") return { error: "Hanya Admin yang bisa mengganti logo." };

    try {
        const response = await fetch(`${BASE_URL}/input-logo`, {
            method: "POST",
            headers: { "Content-Type": "application/json", "Accept": "application/json", ...(await headerPengguna(session)) },
            body: JSON.stringify({ logo, userUbah: session.nama }),
            signal: AbortSignal.timeout(20000),
        });
        const result = await response.json().catch(() => ({}));
        if (!response.ok) {
            return {
                error: response.status === 404
                    ? "Server belum mendukung ganti logo. Pastikan backend terbaru sudah dipasang."
                    : result.message || "Gagal menyimpan logo.",
            };
        }
        PengaturanService.hapusCacheHakAkses();
        return { success: result.message || "Logo berhasil disimpan." };
    } catch (error) {
        console.error("Simpan logo error:", error);
        return { error: "Gagal terhubung ke server. Periksa koneksi lalu coba lagi." };
    }
}
