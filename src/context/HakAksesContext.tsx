"use client";

import { bolehAksi, HAK_AKSES_BAWAAN } from "@/src/lib/roleAccess";
import { HakAkses, Pengaturan, PENGATURAN_BAWAAN } from "@/src/types/pengaturan";
import { createContext, ReactNode, useCallback, useContext } from "react";

// pengaturan yang dibutuhkan komponen client (satuan item, metode bayar aktif)
export type PengaturanKlien = Pick<Pengaturan, "daftarSatuan" | "metodeAktif" | "metodePembelianAktif" | "tanggalResetLimit">;

interface HakAksesContextType {
    role?: string;
    hakAkses: HakAkses;
    pengaturan?: PengaturanKlien;
}

const HakAksesContext = createContext<HakAksesContextType>({ hakAkses: HAK_AKSES_BAWAAN });

// hak akses dari Pengaturan → Hak Akses, diisi layout dashboard
export function HakAksesProvider({ role, hakAkses, pengaturan, children }: HakAksesContextType & { children: ReactNode }) {
    return (
        <HakAksesContext.Provider value={{ role, hakAkses, pengaturan }}>
            {children}
        </HakAksesContext.Provider>
    );
}

// boleh("penjualan.hapus") → true/false untuk pengguna yang login (Admin selalu true)
export function useBoleh() {
    const { role, hakAkses } = useContext(HakAksesContext);
    return useCallback((aksi: string) => bolehAksi(role, aksi, hakAkses), [role, hakAkses]);
}

const pisah = (nilai: string) => nilai.split(",").map((v) => v.trim()).filter(Boolean);

// hak akses semua role (untuk keterangan hak akses di Pengaturan)
export function useHakAkses() {
    return useContext(HakAksesContext).hakAkses;
}

// satuan item & metode bayar yang aktif (Pengaturan → Aturan Transaksi)
export function usePengaturanKlien() {
    const p = useContext(HakAksesContext).pengaturan ?? PENGATURAN_BAWAAN;
    return {
        daftarSatuan: pisah(p.daftarSatuan),
        metodeAktif: pisah(p.metodeAktif),
        metodePembelianAktif: pisah(p.metodePembelianAktif),
        tanggalResetLimit: Number(p.tanggalResetLimit) || 21,
    };
}
