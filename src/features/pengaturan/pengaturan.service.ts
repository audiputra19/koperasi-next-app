import { apiFetch } from "@/src/lib/apiClient";
import { bacaHakAkses } from "@/src/lib/roleAccess";
import { HakAkses, LogAktivitas, Pengaturan, PENGATURAN_BAWAAN, PengaturanResponse } from "@/src/types/pengaturan";

// pengaturan dibaca di tiap request (middleware & layout), jadi disimpan sebentar di memori server
let cachePengaturan: { data: Pengaturan; waktu: number } | null = null;
let cacheLogo: { data: string; waktu: number } | null = null;
const UMUR_CACHE_MS = 30_000;

let sedangAmbil: Promise<Pengaturan> | null = null;

const ambilPengaturanServer = (): Promise<Pengaturan> => {
    sedangAmbil ??= apiFetch<PengaturanResponse>('/get-pengaturan', {
        method: 'POST',
        cache: 'no-store',
        signal: AbortSignal.timeout(1500), // API lambat tidak boleh menahan pindah halaman (Input Kasir/Pembelian)
    })
        .then((hasil) => {
            const data = { ...PENGATURAN_BAWAAN, ...hasil.data };
            cachePengaturan = { data, waktu: Date.now() };
            return data;
        })
        // server tidak bisa diakses: pakai data terakhir, atau bawaan
        .catch(() => cachePengaturan?.data ?? PENGATURAN_BAWAAN)
        .finally(() => { sedangAmbil = null; });
    return sedangAmbil;
};

const getPengaturanCepat = async (): Promise<Pengaturan> => {
    if (cachePengaturan) {
        // data lama langsung dipakai, diperbarui di belakang (halaman tidak menunggu API)
        if (Date.now() - cachePengaturan.waktu >= UMUR_CACHE_MS) void ambilPengaturanServer();
        return cachePengaturan.data;
    }
    return ambilPengaturanServer();
};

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
    // versi cepat (cache 30 detik) untuk layout & middleware
    getPengaturanCepat,
    getHakAkses: async (): Promise<HakAkses> => bacaHakAkses((await getPengaturanCepat()).hakAkses),
    // Admin dibatasi 1 tab (Pengaturan → Hak Akses)
    getSatuTabAdmin: async (): Promise<boolean> => (await getPengaturanCepat()).satuTabAdmin !== "0",
    // logo koperasi (data URL), "" = logo bawaan aplikasi. segar = selalu ambil dari server (logo baru langsung tampil)
    getLogo: async (segar = false): Promise<string> => {
        if (!segar && cacheLogo && Date.now() - cacheLogo.waktu < UMUR_CACHE_MS) return cacheLogo.data;
        try {
            const hasil = await apiFetch<{ logo: string }>('/get-logo', {
                method: 'POST',
                cache: 'no-store',
                signal: AbortSignal.timeout(5000),
            });
            cacheLogo = { data: hasil.logo ?? "", waktu: Date.now() };
            return cacheLogo.data;
        } catch {
            return cacheLogo?.data ?? "";
        }
    },
    getLogAktivitas: async (tglDari: string, tglSampai: string): Promise<LogAktivitas[]> => {
        const hasil = await apiFetch<{ data: LogAktivitas[] }>('/get-log-aktivitas', {
            method: 'POST',
            body: JSON.stringify({ tglDari, tglSampai }),
            cache: 'no-store',
        });
        return hasil.data ?? [];
    },
    hapusCacheHakAkses: () => {
        cachePengaturan = null;
        cacheLogo = null;
    },
};
