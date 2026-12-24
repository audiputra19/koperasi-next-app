"use server";

import { BASE_URL } from "@/src/lib/apiClient";
import { getSesiBoleh, headerPengguna } from "@/src/lib/session";
import { MenuState } from "@/src/types/menu";
import { SimpananPayload, UbahSimpananPayload } from "@/src/types/simpanan";

const SIMPANAN_TIMEOUT_MS = 20000;
const JENIS = ["pokok", "wajib", "sukarela"];
const TANGGAL = /^\d{4}-\d{2}-\d{2}$/;

async function kirimSimpanan(endpoint: string, body: unknown, pesanGagal: string): Promise<MenuState> {
    try {
        const response = await fetch(`${BASE_URL}${endpoint}`, {
            method: "POST",
            signal: AbortSignal.timeout(SIMPANAN_TIMEOUT_MS),
            headers: {
                "Content-Type": "application/json",
                "Accept": "application/json",
                ...(await headerPengguna()), // untuk log aktivitas
            },
            body: JSON.stringify(body)
        });

        const result = await response.json().catch(() => ({}));

        if (!response.ok) {
            if (response.status === 404) return { error: "Server belum mendukung simpanan. Perbarui backend (Docker) dulu." };
            return { error: result.message || pesanGagal };
        }

        return { success: result.message || "Berhasil." };
    } catch (error) {
        console.error(`Simpanan ${endpoint} Error:`, error);
        if ((error as { name?: string })?.name === "TimeoutError") {
            return { error: "Server tidak merespons, status belum pasti. Muat ulang halaman lalu cek riwayat simpanan (simpan ulang tidak akan dobel)." };
        }
        return { error: "Gagal terhubung ke server, data belum tersimpan." };
    }
}

const TOLAK = { error: "Anda tidak punya izin mengelola simpanan. Hubungi Admin." };

// setor / tarik untuk 1 atau banyak anggota sekaligus (mis. potongan wajib bulanan)
export async function simpanSimpanan(payload: SimpananPayload): Promise<MenuState> {
    const session = await getSesiBoleh("simpanan.kelola");
    if (!session) return TOLAK;
    if (!JENIS.includes(payload.jenis)) return { error: "Pilih jenis simpanan." };
    if (payload.tipe !== "setor" && payload.tipe !== "tarik") return { error: "Pilih setor atau tarik." };
    const rutin = payload.rutin;
    if (rutin) {
        if (!/^\d{4}-\d{2}$/.test(rutin.mulaiBulan)) return { error: "Pilih bulan mulai." };
        if (payload.jenis === "pokok" || payload.tipe !== "setor") return { error: "Setoran rutin hanya untuk setoran Simpanan Wajib & Sukarela." };
    } else if (!TANGGAL.test(payload.tanggal)) return { error: "Tanggal wajib diisi." };
    const items = payload.items
        .map((i) => ({ kdPelanggan: String(i.kdPelanggan), nama: i.nama, jumlah: Math.round(Number(i.jumlah)) }));
    if (items.length === 0) return { error: "Pilih minimal 1 anggota." };
    const kosong = items.find((i) => !Number.isFinite(i.jumlah) || i.jumlah <= 0);
    if (kosong) return { error: `Jumlah untuk ${kosong.nama || kosong.kdPelanggan} belum diisi.` };

    return kirimSimpanan(rutin ? "/input-simpanan-rutin" : "/input-simpanan", {
        ...(rutin ? { mulaiBulan: rutin.mulaiBulan } : { tanggal: payload.tanggal, tipe: payload.tipe }),
        jenis: payload.jenis,
        keterangan: payload.keterangan,
        items,
        userBuat: session.nama,
        role: session.role,
    }, "Gagal menyimpan simpanan.");
}

export async function ubahSimpanan(payload: UbahSimpananPayload): Promise<MenuState> {
    const session = await getSesiBoleh("simpanan.kelola");
    if (!session) return TOLAK;
    const jumlah = Math.round(Number(payload.jumlah));
    if (!Number.isFinite(jumlah) || jumlah <= 0) return { error: "Jumlah harus lebih dari 0." };
    if (!TANGGAL.test(payload.tanggal)) return { error: "Tanggal wajib diisi." };

    return kirimSimpanan("/update-simpanan", {
        idSimpanan: payload.idSimpanan,
        tanggal: payload.tanggal,
        jumlah,
        keterangan: payload.keterangan,
        userUbah: session.nama,
        role: session.role,
    }, "Gagal mengubah simpanan.");
}

export async function hapusSimpanan(idSimpanan: number): Promise<MenuState> {
    const session = await getSesiBoleh("simpanan.kelola");
    if (!session) return TOLAK;
    return kirimSimpanan("/delete-simpanan", { idSimpanan, role: session.role }, "Gagal menghapus simpanan.");
}
