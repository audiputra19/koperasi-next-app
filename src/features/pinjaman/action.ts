"use server";

import { BASE_URL } from "@/src/lib/apiClient";
import { getSession, headerPengguna } from "@/src/lib/session";
import { bolehAksi } from "@/src/lib/roleAccess";
import { PengaturanService } from "@/src/features/pengaturan/pengaturan.service";
import { MenuState } from "@/src/types/menu";
import { PinjamanPayload } from "@/src/types/pinjaman";
import { MAKS_LAMA_ANGSURAN } from "./simulasi";

const PINJAMAN_TIMEOUT_MS = 20000;

async function kirimPinjaman(endpoint: string, body: unknown, pesanGagal: string): Promise<MenuState> {
    try {
        const response = await fetch(`${BASE_URL}${endpoint}`, {
            method: "POST",
            signal: AbortSignal.timeout(PINJAMAN_TIMEOUT_MS),
            headers: {
                "Content-Type": "application/json",
                "Accept": "application/json",
                ...(await headerPengguna()), // untuk log aktivitas
            },
            body: JSON.stringify(body)
        });

        const result = await response.json().catch(() => ({}));

        if (!response.ok) {
            return { error: result.message || pesanGagal };
        }

        return { success: result.message || "Berhasil." };
    } catch (error) {
        console.error(`Pinjaman ${endpoint} Error:`, error);
        if ((error as { name?: string })?.name === "TimeoutError") {
            return { error: "Server tidak merespons, status belum pasti. Muat ulang halaman lalu cek daftar pengajuan." };
        }
        return { error: "Gagal terhubung ke server, data belum tersimpan." };
    }
}

// pengajuan selalu atas nama pengguna yang login
export async function ajukanPinjaman(payload: PinjamanPayload): Promise<MenuState> {
    const session = await getSession();
    if (!session) {
        return { error: "Sesi habis, silakan login ulang." };
    }

    const jumlah = Math.round(Number(payload.jumlah));
    const lamaAngsuran = Number(payload.lamaAngsuran);
    if (!Number.isFinite(jumlah) || jumlah <= 0) {
        return { error: "Jumlah pinjaman wajib diisi." };
    }
    if (!Number.isInteger(lamaAngsuran) || lamaAngsuran < 1 || lamaAngsuran > MAKS_LAMA_ANGSURAN) {
        return { error: `Lama angsuran 1 - ${MAKS_LAMA_ANGSURAN} bulan.` };
    }

    return kirimPinjaman("/input-pinjaman", {
        jenis: payload.jenis,
        kdPelanggan: String(session.userId),
        nama: session.nama,
        statusKaryawan: payload.statusKaryawan,
        divisi: payload.divisi,
        tahunMasuk: payload.tahunMasuk,
        jumlah,
        lamaAngsuran,
        keterangan: payload.keterangan,
        userBuat: session.nama,
    }, "Gagal mengirim pengajuan.");
}

// setujui/tolak: Admin (izin pinjaman.proses). batal: pemohon sendiri selama menunggu, atau petugas.
export async function ubahStatusPinjaman(idPinjaman: number, aksi: "setujui" | "tolak" | "batal", catatan?: string): Promise<MenuState> {
    const session = await getSession();
    if (!session) {
        return { error: "Sesi habis, silakan login ulang." };
    }

    const isPetugas = bolehAksi(session.role, "pinjaman.proses", await PengaturanService.getHakAkses());
    if (aksi !== "batal" && !isPetugas) {
        return { error: "Hanya Admin yang bisa menyetujui atau menolak pengajuan." };
    }

    return kirimPinjaman("/status-pinjaman", {
        idPinjaman,
        aksi,
        catatan: catatan ?? "",
        userProses: session.nama,
        role: session.role,
        // pemohon membatalkan pengajuannya sendiri → backend memastikan pemiliknya
        kdPelanggan: isPetugas ? undefined : String(session.userId),
    }, "Gagal mengubah status pengajuan.");
}
