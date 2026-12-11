import { apiFetch } from "@/src/lib/apiClient"
import { BulanTitipanDana } from "@/src/types/titipanDana"

export const TitipanDanaService = {
    // isi 1 bulan (YYYY-MM); belum disimpan → isi bulan tersimpan terakhir sebelumnya. kdPelanggan = milik 1 anggota saja
    getTitipanDana: async (bulan: string, kdPelanggan?: string): Promise<BulanTitipanDana> => {
        return apiFetch<BulanTitipanDana>('/get-titipan-dana', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(kdPelanggan ? { bulan, kdPelanggan } : { bulan }),
            cache: 'no-store'
        })
    },
}
