import { apiFetch } from "@/src/lib/apiClient";
import { PENGATURAN_BAWAAN, PengaturanResponse } from "@/src/types/pengaturan";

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
};
