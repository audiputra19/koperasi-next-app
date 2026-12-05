import { apiFetch } from "@/src/lib/apiClient"
import { DaftarPenjualan, DaftarPenjualanDetail, DeletePenjualan } from "@/src/types/penjualan"
import { OrderBelanja, PesananPreOrder, PreOrder } from "@/src/types/belanja"

export const PenjualanService = {
    getDaftarPenjualan: async(tglDari?: string, tglSampai?: string): Promise<DaftarPenjualan[]> => {
        return apiFetch<DaftarPenjualan[]>('/get-kasir', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ tglDari, tglSampai }),
            cache: 'no-store'
        })
    },
    getDaftarPenjualanDetail: async(idTransaksi: string): Promise<DaftarPenjualanDetail[]> => {
        return apiFetch<DaftarPenjualanDetail[]>('/get-kasirdetail', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ idTransaksi }),
            cache: 'no-store'
        })
    },
    getDaftarOrder: async (status?: string, tglDari?: string, tglSampai?: string): Promise<OrderBelanja[]> => {
        return apiFetch<OrderBelanja[]>('/get-order', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ status, tglDari, tglSampai }),
            cache: 'no-store'
        })
    },
    getDaftarPreOrder: async (berlangsung?: boolean, idPo?: number): Promise<PreOrder[]> => {
        return apiFetch<PreOrder[]>('/get-preorder', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ berlangsung, idPo }),
            cache: 'no-store'
        })
    },
    getPesananPreOrder: async (filter: { idPo?: number; kdPelanggan?: string; status?: string }): Promise<PesananPreOrder[]> => {
        return apiFetch<PesananPreOrder[]>('/get-pesanan-preorder', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(filter),
            cache: 'no-store'
        })
    },
    deletePenjualan: async (idTransaksi: string, role?: string, nama?: string): Promise<DeletePenjualan> => {
        return apiFetch<DeletePenjualan>('/delete-kasir', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                ...(nama ? { 'X-Pengguna': encodeURIComponent(nama) } : {}),
                ...(role ? { 'X-Role': role } : {}),
            },
            body: JSON.stringify({ idTransaksi, role }),
            cache: 'no-store'
        })
    },
}