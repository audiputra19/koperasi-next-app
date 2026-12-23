"use server";

import { BASE_URL } from "@/src/lib/apiClient";
import { getSesiBoleh, headerPengguna } from "@/src/lib/session";
import { MenuState } from "@/src/types/menu";

const TIMEOUT_MS = 20000;
const BULAN = /^\d{4}-(0[1-9]|1[0-2])$/;
const TOLAK = { error: "Anda tidak punya izin mengirim bon koperasi ke payroll. Hubungi Admin." };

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
            if (response.status === 404 && !result.message) return { error: "Server belum mendukung fitur ini. Perbarui backend (Docker) dulu." };
            return { error: result.message || pesanGagal };
        }

        return { success: result.message || "Berhasil." };
    } catch (error) {
        console.error(`Bon koperasi ${endpoint} Error:`, error);
        if ((error as { name?: string })?.name === "TimeoutError") {
            return { error: "Server tidak merespons, status belum pasti. Muat ulang halaman lalu cek lagi (kirim ulang tidak akan dobel)." };
        }
        return { error: "Gagal terhubung ke server, status belum pasti. Muat ulang halaman lalu cek lagi." };
    }
}

// kirim potongan koperasi ke payroll (karyawan yang sudah ada di bulan itu diganti jumlahnya)
export async function kirimBonPayroll(bulan: string, items: { kode: string; jumlah: number }[]): Promise<MenuState> {
    const session = await getSesiBoleh("bon.kirim");
    if (!session) return TOLAK;
    if (!BULAN.test(bulan)) return { error: "Bulan tidak valid." };
    if (items.length === 0) return { error: "Tidak ada bon yang dikirim." };
    if (items.some((i) => !Number.isInteger(i.jumlah) || i.jumlah < 0)) return { error: "Ada jumlah bon yang tidak valid." };
    return kirim("/kirim-bon-payroll", { bulan, items, role: session.role }, "Gagal mengirim bon koperasi.");
}

export async function hapusBonPayroll(bulan: string, kode: string): Promise<MenuState> {
    const session = await getSesiBoleh("bon.kirim");
    if (!session) return TOLAK;
    if (!BULAN.test(bulan)) return { error: "Bulan tidak valid." };
    return kirim("/hapus-bon-payroll", { bulan, kode, role: session.role }, "Gagal menghapus bon koperasi.");
}
