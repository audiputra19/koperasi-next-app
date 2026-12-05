"use server";

import { BASE_URL } from "@/src/lib/apiClient";
import { MenuState } from "@/src/types/menu";
import { EditPembelianPayload, PembelianPayload } from "@/src/types/pembelian";
import { revalidatePath } from "next/cache";
import { getSession, headerPengguna } from "@/src/lib/session";

const PEMBELIAN_TIMEOUT_MS = 20000;

function pesanGagalPembelian(error: unknown): string {
    if ((error as { name?: string })?.name === "TimeoutError") {
        return "Server tidak merespons. Data pembelian tidak hilang, silakan tekan Simpan kembali.";
    }
    return "Gagal terhubung ke server. Data pembelian tidak hilang, silakan periksa koneksi lalu tekan Simpan kembali.";
}

export async function addTransaksiPembelian(
    payload: PembelianPayload
): Promise<MenuState> {
    try {
        const response = await fetch(`${BASE_URL}/input-pembelian`, {
            method: "POST",
            signal: AbortSignal.timeout(PEMBELIAN_TIMEOUT_MS),
            headers: {
                "Content-Type": "application/json",
                "Accept": "application/json",
                ...(await headerPengguna()), // untuk log aktivitas
            },
            body: JSON.stringify(payload)
        });

        const result = await response.json();

        if (!response.ok) {
            return { error: result.message || "Gagal menyimpan transaksi ke server." };
        }

        revalidatePath("/inputPembelian");
        return { success: result.message || "Transaksi berhasil disimpan!" };
    } catch (error) {
        console.error("Add Transaksi Pembelian Error:", error);
        return { error: pesanGagalPembelian(error) };
    }
}

export async function editTransaksiPembelian(
    payload: EditPembelianPayload
): Promise<MenuState> {
    try {
        const response = await fetch(`${BASE_URL}/update-pembelian`, {
            method: "POST",
            signal: AbortSignal.timeout(PEMBELIAN_TIMEOUT_MS),
            headers: {
                "Content-Type": "application/json",
                "Accept": "application/json",
                ...(await headerPengguna()), // untuk log aktivitas
            },
            body: JSON.stringify({ ...payload, role: (await getSession())?.role })
        });

        const result = await response.json();

        if (!response.ok) {
            return { error: result.message || "Gagal menyimpan transaksi ke server." };
        }

        revalidatePath("/inputPembelian");
        return { success: result.message || "Transaksi berhasil disimpan!" };
    } catch (error) {
        console.error("Edit Transaksi Pembelian Error:", error);
        return { error: pesanGagalPembelian(error) };
    }
}

export async function addHargaItem(
    prevState: MenuState | null,
    formData: FormData
): Promise<MenuState> {
    const kdItem = formData.get("kdItem");
    const hargaBeli = formData.get("hargaBeli");
    const hargaJual = formData.get("hargaJual");

    try {
        const response = await fetch(`${BASE_URL}/input-hargaitem`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Accept": "application/json",
                ...(await headerPengguna()), // untuk log aktivitas
            },
            body: JSON.stringify({
                kdItem,
                hargaBeli,
                hargaJual
            })
        });

        const result = await response.json();

        if (!response.ok) {
            return { error: result.message || "Gagal menambahkan harga item ke server." };
        }

        revalidatePath("/daftarPembelian");
        
        return { success: result.message || "Harga item berhasil ditambahkan" };
        
    } catch (error) {
        console.error("Add Harga Item Error:", error);
        return { error: "Gagal terhubung ke server." };
    }
}