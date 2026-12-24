"use server";

import { BASE_URL } from "@/src/lib/apiClient";
import { getSession, headerPengguna } from "@/src/lib/session";
import { bolehAksi } from "@/src/lib/roleAccess";
import { PengaturanService } from "@/src/features/pengaturan/pengaturan.service";
import { MenuState } from "@/src/types/menu";
import { PinjamanPayload } from "@/src/types/pinjaman";
import { INFO_JENIS } from "./simulasi";

const PINJAMAN_TIMEOUT_MS = 20000;

async function kirimPinjaman(endpoint: string, body: unknown, pesanGagal: string): Promise<MenuState> {
    try {
        const response = await fetch(`${BASE_URL}${endpoint}`, {
            method: "POST",
            signal: AbortSignal.timeout(PINJAMAN_TIMEOUT_MS),
            headers: {
                "Content-Type": "application/json",
                "Accept": "application/json",
                ...(await headerPengguna()), // untuk log aktivitas
            },
            body: JSON.stringify(body)
        });

        const result = await response.json().catch(() => ({}));

        if (!response.ok) {
            return { error: result.message || pesanGagal };
        }

        return { success: result.message || "Berhasil." };
    } catch (error) {
        console.error(`Pinjaman ${endpoint} Error:`, error);
        if ((error as { name?: string })?.name === "TimeoutError") {
            return { error: "Server tidak merespons, status belum pasti. Muat ulang halaman lalu cek daftar pengajuan." };
        }
        return { error: "Gagal terhubung ke server, data belum tersimpan." };
    }
}

// edit kasbon: batas nominal dicek backend (petugas dengan izin kasbon.kelola bebas mengubah nominal)
function cekPayload(payload: PinjamanPayload, edit = false): string | null {
    const info = INFO_JENIS[payload.jenis];
    if (!info) return "Jenis pinjaman tidak valid.";
    const jumlah = Math.round(Number(payload.jumlah));
    const lamaAngsuran = Number(payload.lamaAngsuran);
    if (!Number.isFinite(jumlah) || jumlah <= 0) return "Jumlah pinjaman wajib diisi.";
    if (jumlah > info.maksJumlah && !(edit && info.mingguan)) return `Maksimal ${info.nama} Rp ${info.maksJumlah.toLocaleString("id-ID")}.`;
    if (!Number.isInteger(lamaAngsuran) || lamaAngsuran < 1 || lamaAngsuran > info.maksLama) {
        return `Lama angsuran 1 - ${info.maksLama} bulan.`;
    }
    if (!payload.ttdPengaju && info.ttdPemohon) return "Tanda tangan pemohon wajib diisi.";
    return null;
}

// pengajuan atas nama pengguna yang login; kasbon: petugas (izin kasbon.kelola) boleh atas nama anggota lain
export async function ajukanPinjaman(payload: PinjamanPayload, atasNama?: { kode: string; nama: string }): Promise<MenuState> {
    const session = await getSession();
    if (!session) {
        return { error: "Sesi habis, silakan login ulang." };
    }
    const salah = cekPayload(payload);
    if (salah) return { error: salah };
    const orangLain = !!atasNama && atasNama.kode !== String(session.userId);
    if (orangLain && (payload.jenis !== "kasbon" || !bolehAksi(session.role, "kasbon.kelola", await PengaturanService.getHakAkses()))) {
        return { error: "Anda tidak punya izin menginput kasbon atas nama anggota." };
    }

    const jumlah = Math.round(Number(payload.jumlah));
    const lamaAngsuran = Number(payload.lamaAngsuran);
    return kirimPinjaman("/input-pinjaman", {
        jenis: payload.jenis,
        kdPelanggan: orangLain ? atasNama.kode : String(session.userId),
        nama: orangLain ? atasNama.nama : session.nama,
        statusKaryawan: payload.statusKaryawan,
        divisi: payload.divisi,
        tahunMasuk: payload.tahunMasuk,
        jumlah,
        lamaAngsuran,
        keterangan: payload.keterangan,
        userBuat: session.nama,
        role: session.role, // kasbon: Admin boleh mengajukan s/d Jumat
        ttdPengaju: payload.ttdPengaju,
        idTopup: payload.idTopup,
    }, "Gagal mengirim pengajuan.");
}

// edit pengajuan sendiri selama masih menunggu persetujuan (kasbon: juga petugas dengan izin kasbon.kelola, dicek backend)
export async function editPinjaman(idPinjaman: number, payload: PinjamanPayload): Promise<MenuState> {
    const session = await getSession();
    if (!session) {
        return { error: "Sesi habis, silakan login ulang." };
    }
    const salah = cekPayload(payload, true);
    if (salah) return { error: salah };

    return kirimPinjaman("/update-pinjaman", {
        idPinjaman,
        kdPelanggan: String(session.userId),
        statusKaryawan: payload.statusKaryawan,
        divisi: payload.divisi,
        tahunMasuk: payload.tahunMasuk,
        jumlah: Math.round(Number(payload.jumlah)),
        lamaAngsuran: Number(payload.lamaAngsuran),
        keterangan: payload.keterangan,
        ttdPengaju: payload.ttdPengaju,
        idTopup: payload.idTopup,
    }, "Gagal menyimpan perubahan pengajuan.");
}

// setujui/tolak: Admin (izin pinjaman.proses). batal: pemohon sendiri selama menunggu, atau petugas.
export async function ubahStatusPinjaman(
    idPinjaman: number,
    aksi: "setujui" | "tolak" | "batal",
    catatan?: string,
    ttdPenyetuju?: string,
    tanggalAcc?: string, // "YYYY-MM-DD", untuk setujui (kosong = hari ini)
    ubahan?: { jumlah: number; lamaAngsuran: number } // setujui dengan jumlah/lama yang diubah Admin (kosong = sesuai pengajuan)
): Promise<MenuState> {
    const session = await getSession();
    if (!session) {
        return { error: "Sesi habis, silakan login ulang." };
    }

    const isPetugas = bolehAksi(session.role, "pinjaman.proses", await PengaturanService.getHakAkses());
    if (aksi !== "batal" && !isPetugas) {
        return { error: "Hanya Admin yang bisa menyetujui atau menolak pengajuan." };
    }

    return kirimPinjaman("/status-pinjaman", {
        idPinjaman,
        aksi,
        catatan: catatan ?? "",
        userProses: session.nama,
        role: session.role,
        // pemohon membatalkan pengajuannya sendiri → backend memastikan pemiliknya
        kdPelanggan: isPetugas ? undefined : String(session.userId),
        ttdPenyetuju: aksi === "setujui" ? ttdPenyetuju : undefined,
        tanggalAcc: aksi === "setujui" ? tanggalAcc : undefined,
        ...(aksi === "setujui" && ubahan ? { jumlah: Math.round(Number(ubahan.jumlah)), lamaAngsuran: Number(ubahan.lamaAngsuran) } : {}),
    }, "Gagal mengubah status pengajuan.");
}

// kasbon: Admin menyetujui (dengan satu tanggal acc, tanpa tanda tangan) atau menolak banyak pengajuan sekaligus.
// Tiap pengajuan tetap lewat /status-pinjaman (cek status menunggu di backend), dikirim 4 sekaligus.
export async function prosesKasbonMassal(idPinjaman: number[], aksi: "setujui" | "tolak", tanggalAcc: string): Promise<MenuState & { berhasil?: number[] }> {
    const session = await getSession();
    if (!session) {
        return { error: "Sesi habis, silakan login ulang." };
    }
    if (!bolehAksi(session.role, "pinjaman.proses", await PengaturanService.getHakAkses())) {
        return { error: "Hanya Admin yang bisa menyetujui atau menolak pengajuan." };
    }
    if (aksi === "setujui" && !/^\d{4}-\d{2}-\d{2}$/.test(tanggalAcc)) {
        return { error: "Tanggal acc tidak valid." };
    }
    const daftar = [...new Set(idPinjaman.filter((id) => Number.isInteger(id) && id > 0))];
    if (daftar.length === 0) return { error: "Pilih pengajuan kasbon terlebih dahulu." };

    const berhasil: number[] = [];
    const gagal: string[] = [];
    for (let i = 0; i < daftar.length; i += 4) {
        const hasil = await Promise.all(daftar.slice(i, i + 4).map((id) => kirimPinjaman("/status-pinjaman", {
            idPinjaman: id,
            aksi,
            catatan: "",
            userProses: session.nama,
            role: session.role,
            tanggalAcc: aksi === "setujui" ? tanggalAcc : undefined,
        }, aksi === "setujui" ? "Gagal menyetujui pengajuan." : "Gagal menolak pengajuan.")));
        hasil.forEach((h, j) => (h.error ? gagal.push(h.error) : berhasil.push(daftar[i + j])));
    }

    if (berhasil.length === 0) return { error: gagal[0] ?? "Gagal memproses pengajuan.", berhasil };
    return {
        success: `${berhasil.length} kasbon ${aksi === "setujui" ? "disetujui" : "ditolak"}.`,
        error: gagal.length ? `${gagal.length} gagal: ${gagal[0]}` : undefined,
        berhasil,
    };
}

// Admin mengubah tanggal acc pinjaman yang sudah disetujui (bulan angsuran ikut bergeser)
export async function ubahTanggalAcc(idPinjaman: number, tanggalAcc: string): Promise<MenuState> {
    const session = await getSession();
    if (!session) {
        return { error: "Sesi habis, silakan login ulang." };
    }
    if (!bolehAksi(session.role, "pinjaman.proses", await PengaturanService.getHakAkses())) {
        return { error: "Hanya Admin yang bisa mengubah tanggal acc." };
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(tanggalAcc)) {
        return { error: "Tanggal acc tidak valid." };
    }

    return kirimPinjaman("/tanggal-acc-pinjaman", {
        idPinjaman,
        tanggalAcc,
        role: session.role,
        userProses: session.nama,
    }, "Gagal mengubah tanggal acc.");
}
