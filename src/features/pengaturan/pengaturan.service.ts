import { apiFetch } from "@/src/lib/apiClient";
import { bacaHakAkses } from "@/src/lib/roleAccess";
import { HakAkses, PENGATURAN_BAWAAN, PengaturanResponse } from "@/src/types/pengaturan";

// hak akses dibaca di tiap request (middleware), jadi disimpan sebentar di memori server
let cacheHakAkses: { data: HakAkses; waktu: number } | null = null;
const UMUR_CACHE_MS = 30_000;

export const PengaturanService = {
    getPengaturan: async (): Promise<PengaturanResponse> => {
        try {
            const hasil = await apiFetch<PengaturanResponse>('/get-pengaturan', {
                method: 'POST',
                cache: 'no-store',
            });
            return { data: { ...PENGATURAN_BAWAAN, ...hasil.data }, terakhirDiubah: hasil.terakhirDiubah ?? null };
        } catch {
            return { data: PENGATURAN_BAWAAN, terakhirDiubah: null };
        }
    },
    getHakAkses: async (): Promise<HakAkses> => {
        if (cacheHakAkses && Date.now() - cacheHakAkses.waktu < UMUR_CACHE_MS) return cacheHakAkses.data;
        try {
            const hasil = await apiFetch<PengaturanResponse>('/get-pengaturan', {
                method: 'POST',
                cache: 'no-store',
                signal: AbortSignal.timeout(5000),
            });
            const data = bacaHakAkses(hasil.data?.hakAkses);
            cacheHakAkses = { data, waktu: Date.now() };
            return data;
        } catch {
            // server tidak bisa diakses: pakai data terakhir, atau bawaan
            return cacheHakAkses?.data ?? bacaHakAkses(null);
        }
    },
    hapusCacheHakAkses: () => {
        cacheHakAkses = null;
    },
};
