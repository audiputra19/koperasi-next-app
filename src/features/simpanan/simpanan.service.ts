import { apiFetch } from "@/src/lib/apiClient"
import { SaldoSimpanan, Simpanan } from "@/src/types/simpanan"

export const SimpananService = {
    // riwayat setor/tarik (tanpa kdPelanggan = semua anggota), terbaru di atas
    getDaftarSimpanan: async (filter: { kdPelanggan?: string; tglDari?: string; tglSampai?: string }): Promise<Simpanan[]> => {
        return apiFetch<Simpanan[]>('/get-simpanan', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(filter),
            cache: 'no-store'
        })
    },
    // saldo pokok/wajib/sukarela per anggota
    getSaldoSimpanan: async (kdPelanggan?: string): Promise<SaldoSimpanan[]> => {
        return apiFetch<SaldoSimpanan[]>('/get-saldo-simpanan', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(kdPelanggan ? { kdPelanggan } : {}),
            cache: 'no-store'
        })
    },
}
