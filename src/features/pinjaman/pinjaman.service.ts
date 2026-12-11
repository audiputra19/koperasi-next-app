import { apiFetch } from "@/src/lib/apiClient"
import { DataKaryawan, JenisPinjaman, Pinjaman } from "@/src/types/pinjaman"
import { INFO_JENIS } from "./simulasi"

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
        }).then((daftar) => daftar.filter((p) => p.jenis in INFO_JENIS)) // data jenis yang sudah dihapus (Simpan Pinjam) tidak ditampilkan
    },
    // status karyawan, divisi, tahun masuk dari data payroll ("" kalau tidak ada)
    getDataKaryawan: async (kode: string): Promise<DataKaryawan> => {
        return apiFetch<DataKaryawan>('/get-data-karyawan', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ kode }),
            cache: 'no-store'
        })
    },
}
