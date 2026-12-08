import { apiFetch } from "@/src/lib/apiClient"
import { JenisPinjaman, Pinjaman } from "@/src/types/pinjaman"

export const PinjamanService = {
    // tanpa kdPelanggan = semua pengajuan (khusus petugas)
    getDaftarPinjaman: async (filter: { jenis?: JenisPinjaman; kdPelanggan?: string; idPinjaman?: number }): Promise<Pinjaman[]> => {
        return apiFetch<Pinjaman[]>('/get-pinjaman', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(filter),
            cache: 'no-store'
        })
    },
}
