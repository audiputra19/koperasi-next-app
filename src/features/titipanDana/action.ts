"use server";

import { BASE_URL } from "@/src/lib/apiClient";
import { getSesiBoleh, headerPengguna } from "@/src/lib/session";
import { MenuState } from "@/src/types/menu";
import { JenisPotongan, TitipanDana, TransaksiPulsa } from "@/src/types/titipanDana";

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
            if (response.status === 404 && !result.message) return { error: "Server belum mendukung fitur ini. Perbarui backend (Docker) dulu." };
            return { error: result.message || pesanGagal };
        }

        return { success: result.message || "Berhasil." };
    } catch (error) {
        console.error(`Potongan gaji ${endpoint} Error:`, error);
        if ((error as { name?: string })?.name === "TimeoutError") {
            return { error: "Server tidak merespons, status belum pasti. Muat ulang halaman lalu cek lagi (simpan ulang tidak akan dobel)." };
        }
        return { error: "Gagal terhubung ke server, data belum tersimpan." };
    }
}

// titipan = Titipan Dana (Tagihan Pulsa punya action sendiri di bawah, per transaksi)
const JENIS: Record<JenisPotongan, { izin: string; nama: string; simpan: string; hapus: string; ketBawaan: string }> = {
    titipan: { izin: "titipan.kelola", nama: "titipan dana", simpan: "/simpan-titipan-dana", hapus: "/hapus-titipan-dana", ketBawaan: "" },
};
const tolak = (nama: string) => ({ error: `Anda tidak punya izin mengelola ${nama}. Hubungi Admin.` });

// simpan isi 1 bulan (isi lama bulan itu diganti semua)
export async function simpanTitipanDana(bulan: string, items: TitipanDana[], jenis: JenisPotongan = "titipan"): Promise<MenuState> {
    const info = JENIS[jenis];
    if (!info) return { error: "Jenis data tidak valid." };
    const session = await getSesiBoleh(info.izin);
    if (!session) return tolak(info.nama);
    if (!BULAN.test(bulan)) return { error: "Bulan tidak valid." };
    const data = items.map((i) => ({
        kdPelanggan: String(i.kdPelanggan),
        nama: i.nama,
        keterangan: String(i.keterangan ?? "").trim() || info.ketBawaan,
        jumlah: Math.round(Number(i.jumlah)),
    }));
    const kosong = data.find((i) => !i.keterangan || !Number.isFinite(i.jumlah) || i.jumlah <= 0);
    if (kosong) return { error: `Data ${info.nama} untuk ${kosong.nama || kosong.kdPelanggan} belum lengkap.` };

    return kirimTitipan(info.simpan, { bulan, items: data, userUbah: session.nama, role: session.role }, `Gagal menyimpan ${info.nama}.`);
}

export async function hapusTitipanDana(bulan: string, jenis: JenisPotongan = "titipan"): Promise<MenuState> {
    const info = JENIS[jenis];
    if (!info) return { error: "Jenis data tidak valid." };
    const session = await getSesiBoleh(info.izin);
    if (!session) return tolak(info.nama);
    if (!BULAN.test(bulan)) return { error: "Bulan tidak valid." };
    return kirimTitipan(info.hapus, { bulan, role: session.role }, `Gagal menghapus ${info.nama}.`);
}

// tagihan pulsa: simpan 1 transaksi (idPulsa ada = ubah)
export async function simpanTransaksiPulsa(data: Omit<TransaksiPulsa, "idPulsa" | "userBuat" | "userUbah"> & { idPulsa?: number }): Promise<MenuState> {
    const session = await getSesiBoleh("pulsa.kelola");
    if (!session) return tolak("tagihan pulsa");
    const harga = Math.round(Number(data.harga));
    const hargaJual = Math.round(Number(data.hargaJual));
    if (!/^\d{4}-\d{2}-\d{2}$/.test(data.tanggal)) return { error: "Tanggal tidak valid." };
    if (!data.kdPelanggan) return { error: "Pilih anggota dulu." };
    if (!data.jenis.trim()) return { error: "Pilih jenis dulu." };
    if (!Number.isFinite(harga) || harga < 0) return { error: "Harga tidak valid." };
    if (!Number.isFinite(hargaJual) || hargaJual <= 0) return { error: "Harga jual harus lebih dari 0." };

    return kirimTitipan("/simpan-tagihan-pulsa", {
        ...(data.idPulsa ? { idPulsa: data.idPulsa } : {}),
        tanggal: data.tanggal,
        kdPelanggan: String(data.kdPelanggan),
        nama: data.nama,
        nomor: data.nomor.trim(),
        jenis: data.jenis.trim(),
        harga,
        hargaJual,
        keterangan: data.keterangan.trim(),
        user: session.nama,
        role: session.role,
    }, "Gagal menyimpan tagihan pulsa.");
}

export async function hapusTransaksiPulsa(idPulsa: number): Promise<MenuState> {
    const session = await getSesiBoleh("pulsa.kelola");
    if (!session) return tolak("tagihan pulsa");
    if (!Number.isInteger(idPulsa) || idPulsa <= 0) return { error: "Data tidak valid." };
    return kirimTitipan("/hapus-tagihan-pulsa", { idPulsa, role: session.role }, "Gagal menghapus tagihan pulsa.");
}
