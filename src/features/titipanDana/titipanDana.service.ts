import { apiFetch } from "@/src/lib/apiClient"
import { BulanTitipanDana, JenisPotongan } from "@/src/types/titipanDana"

const ENDPOINT_GET: Record<JenisPotongan, string> = { titipan: "/get-titipan-dana", pulsa: "/get-tagihan-pulsa" }

export const TitipanDanaService = {
    // isi 1 bulan (YYYY-MM); belum disimpan → isi bulan tersimpan terakhir sebelumnya. kdPelanggan = milik 1 anggota saja
    // jenis pulsa = Tagihan Pulsa
    getTitipanDana: async (bulan: string, kdPelanggan?: string, jenis: JenisPotongan = "titipan"): Promise<BulanTitipanDana> => {
        return apiFetch<BulanTitipanDana>(ENDPOINT_GET[jenis], {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(kdPelanggan ? { bulan, kdPelanggan } : { bulan }),
            cache: 'no-store'
        })
    },
}
