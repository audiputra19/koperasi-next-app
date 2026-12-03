import { DaftarItem, DaftarPelanggan, DaftarSupplier } from "../../types/menu";
import { apiFetch } from "../../lib/apiClient";

export const MenuService = {
    getDaftarPelanggan: async(userId?: string): Promise<DaftarPelanggan[]> => {
        return apiFetch<DaftarPelanggan[]>('/get-pelanggan', {
            method: 'POST',
            cache: 'no-store',
            body: JSON.stringify(userId ? { userId } : {}),
        })
    },
    getDaftarSupplier: async(): Promise<DaftarSupplier[]> => {
        return apiFetch<DaftarSupplier[]>('/get-supplier', {
            method: 'POST',
            cache: 'no-store'
        })
    },
    // sync = true: backend menyesuaikan stok dengan kartu stok dulu (berat, hanya untuk Daftar Item & SON)
    getDaftarItems: async(sync?: boolean): Promise<DaftarItem[]> => {
        return apiFetch<DaftarItem[]>('/get-items', {
            method: 'POST',
            cache: 'no-store',
            body: JSON.stringify(sync ? { sync: true } : {}),
        })
    },
}