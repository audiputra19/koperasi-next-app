"use server";

import { BASE_URL } from "@/src/lib/apiClient";
import { getSesiBoleh, headerPengguna } from "@/src/lib/session";
import { MenuState } from "@/src/types/menu";
import { TitipanDana } from "@/src/types/titipanDana";

const TITIPAN_TIMEOUT_MS = 20000;
const BULAN = /^\d{4}-(0[1-9]|1[0-2])$/;

async function kirimTitipan(endpoint: string, body: unknown, pesanGagal: string): Promise<MenuState> {
    try {
        const response = await fetch(`${BASE_URL}${endpoint}`, {
            method: "POST",
            signal: AbortSignal.timeout(TITIPAN_TIMEOUT_MS),
            headers: {
                "Content-Type": "application/json",
                "Accept": "application/json",
                ...(await headerPengguna()), // untuk log aktivitas
            },
            body: JSON.stringify(body)
        });

        const result = await response.json().catch(() => ({}));

        if (!response.ok) {
            if (response.status === 404 && !result.message) return { error: "Server belum mendukung titipan dana. Perbarui backend (Docker) dulu." };
            return { error: result.message || pesanGagal };
        }

        return { success: result.message || "Berhasil." };
    } catch (error) {
        console.error(`Titipan Dana ${endpoint} Error:`, error);
        if ((error as { name?: string })?.name === "TimeoutError") {
            return { error: "Server tidak merespons, status belum pasti. Muat ulang halaman lalu cek lagi (simpan ulang tidak akan dobel)." };
        }
        return { error: "Gagal terhubung ke server, data belum tersimpan." };
    }
}

const TOLAK = { error: "Anda tidak punya izin mengelola titipan dana. Hubungi Admin." };

// simpan isi 1 bulan (isi lama bulan itu diganti semua)
export async function simpanTitipanDana(bulan: string, items: TitipanDana[]): Promise<MenuState> {
    const session = await getSesiBoleh("titipan.kelola");
    if (!session) return TOLAK;
    if (!BULAN.test(bulan)) return { error: "Bulan tidak valid." };
    const data = items.map((i) => ({
        kdPelanggan: String(i.kdPelanggan),
        nama: i.nama,
        keterangan: String(i.keterangan ?? "").trim(),
        jumlah: Math.round(Number(i.jumlah)),
    }));
    const kosong = data.find((i) => !i.keterangan || !Number.isFinite(i.jumlah) || i.jumlah <= 0);
    if (kosong) return { error: `Titipan & jumlah untuk ${kosong.nama || kosong.kdPelanggan} belum lengkap.` };

    return kirimTitipan("/simpan-titipan-dana", { bulan, items: data, userUbah: session.nama, role: session.role }, "Gagal menyimpan titipan dana.");
}

export async function hapusTitipanDana(bulan: string): Promise<MenuState> {
    const session = await getSesiBoleh("titipan.kelola");
    if (!session) return TOLAK;
    if (!BULAN.test(bulan)) return { error: "Bulan tidak valid." };
    return kirimTitipan("/hapus-titipan-dana", { bulan, role: session.role }, "Gagal menghapus titipan dana.");
}
