"use server";

import { BASE_URL } from "@/src/lib/apiClient";
import { getSesiBoleh, headerPengguna } from "@/src/lib/session";
import { MenuState } from "@/src/types/menu";

const TIMEOUT_MS = 20000;
const TOLAK = { error: "Anda tidak punya izin mengelola potongan Forkis. Hubungi Admin." };

async function kirim(endpoint: string, body: unknown, pesanGagal: string): Promise<MenuState> {
    try {
        const response = await fetch(`${BASE_URL}${endpoint}`, {
            method: "POST",
            signal: AbortSignal.timeout(TIMEOUT_MS),
            headers: {
                "Content-Type": "application/json",
                "Accept": "application/json",
                ...(await headerPengguna()), // untuk log aktivitas
            },
            body: JSON.stringify(body)
        });

        const result = await response.json().catch(() => ({}));

        if (!response.ok) {
            if (response.status === 404 && !result.message) return { error: "Server belum mendukung Forkis. Perbarui backend (Docker) dulu." };
            return { error: result.message || pesanGagal };
        }

        return { success: result.message || "Berhasil." };
    } catch (error) {
        console.error(`Forkis ${endpoint} Error:`, error);
        return { error: "Gagal terhubung ke server, status belum pasti. Muat ulang halaman lalu cek lagi (simpan ulang tidak akan dobel)." };
    }
}

// baru = tambah karyawan, selain itu ubah nominal
export async function simpanForkis(kode: string, jumlah: number, baru: boolean): Promise<MenuState> {
    const session = await getSesiBoleh("forkis.kelola");
    if (!session) return TOLAK;
    if (!kode) return { error: "Pilih karyawan." };
    if (!Number.isInteger(jumlah) || jumlah <= 0) return { error: "Jumlah potongan harus lebih dari 0." };
    return kirim("/simpan-forkis", { kode, jumlah, baru, role: session.role }, "Gagal menyimpan potongan Forkis.");
}

export async function hapusForkis(kode: string): Promise<MenuState> {
    const session = await getSesiBoleh("forkis.kelola");
    if (!session) return TOLAK;
    return kirim("/hapus-forkis", { kode, role: session.role }, "Gagal menghapus potongan Forkis.");
}
