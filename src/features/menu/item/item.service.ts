import { apiFetch } from "@/src/lib/apiClient"
import { DeleteItem, GetHistoryHargaItemResponse, GetStockItemPayload, GetStockItemResponse } from "@/src/types/item"

export const ItemService = {
    deleteItem: async (kode: string, role?: string, nama?: string): Promise<DeleteItem> => {
        return apiFetch<DeleteItem>('/delete-items', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                ...(nama ? { 'X-Pengguna': encodeURIComponent(nama) } : {}),
                ...(role ? { 'X-Role': role } : {}),
            },
            body: JSON.stringify({ kode, role }),
            cache: 'no-store'
        })
    },

    getStockItem: async (payload: GetStockItemPayload): Promise<GetStockItemResponse> => {
        return apiFetch<GetStockItemResponse>('/get-stock-item', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(payload),
            cache: 'no-store'
        })
    },

    getHistoryHargaItem: async (kode: string): Promise<GetHistoryHargaItemResponse> => {
        return apiFetch<GetHistoryHargaItemResponse>('/get-history-harga-item', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ kode }),
            cache: 'no-store'
        })
    },
}