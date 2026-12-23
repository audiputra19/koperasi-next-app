"use server";

import { BASE_URL, kalauGagal } from "@/src/lib/apiClient";
import { decrypt, headerPengguna } from "@/src/lib/session";
import { bolehAksi } from "@/src/lib/roleAccess";
import { PengaturanService } from "@/src/features/pengaturan/pengaturan.service";
import { MenuState } from "@/src/types/menu";
import { MenuService } from "@/src/features/menu/menu.service";
import { perbaruiSesi } from "@/src/features/auth/action";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";

export async function editPelanggan (
    prevState: MenuState | null,
    formData: FormData
): Promise<MenuState> {
    const cookieStore = await cookies();
    const session = await decrypt(cookieStore.get("session")?.value);

    if (!session?.userId) {
        return { error: "Sesi tidak valid, silakan login ulang." };
    }

    // form lengkap hanya untuk yang punya izin kelola pelanggan (Pengaturan → Hak Akses); lainnya hanya password sendiri
    const formLengkap = session.role !== "Anggota" && bolehAksi(session.role, "pelanggan.kelola", await PengaturanService.getHakAkses());
    const password = formData.get("password") as string | null;
    // password baru diketik 2x di form (konfirmasi), minimal 6 karakter (sama dengan ganti password di Pengaturan)
    if (password) {
        if (password !== formData.get("konfirmasi_password")) return { error: "Konfirmasi password tidak sama." };
        if (password.length < 6) return { error: "Password minimal 6 karakter." };
    }

    let payload: Record<string, unknown>;

    if (!formLengkap) {
        // Anggota
        if (!password) {
            return { error: "Password wajib diisi." };
        }

        payload = {
            kode: session.userId,
            password,
        };
    } else {
        // Admin/Pengawas: proses form lengkap seperti biasa
        const id = formData.get("id_pelanggan");
        const idKategori = formData.get("id_kategori");
        const limitBelanja = formData.get("limit_belanja");
        const kredit = formData.get("kredit");
        const role = formData.get("role");

        if (!id) {
            return { error: "ID Pelanggan tidak ditemukan" };
        }

        if (!idKategori || !limitBelanja || !kredit) {
            return { error: "Form wajib diisi." };
        }

        payload = {
            kode: id,
            idKategori,
            limitBelanja,
            kredit,
            role,
            password: password || undefined,
        };
    }

    try {
        const response = await fetch(`${BASE_URL}/input-pelanggan`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Accept": "application/json",
                ...(await headerPengguna()), // untuk log aktivitas
            },
            body: JSON.stringify(payload)
        });

        const result = await response.json();

        if(!response.ok) {
            return { error: result.message || "Gagal memperbarui data pelanggan." };
        }

        // password sendiri diganti: token lama tidak berlaku lagi
        if (password && String(payload.kode) === String(session.userId)) await perbaruiSesi(password);

        revalidatePath("/daftarPelanggan");

        return {success: result.message || "Pelanggan berhasil diperbarui" };
    } catch (error) {
        console.error("Edit Pelanggan Error:", error);
        return { error: "Gagal terhubung ke server." };
    }
}
// Anggota mengatur pembayaran kredit & limit belanjanya sendiri dari halaman Akun.
// Kategori anggota tetap (diambil dari data tersimpan). Limit wajib > 0 (0 = tanpa limit, hanya bisa diatur petugas).
export async function ubahKreditSaya(kredit: boolean, limitBelanja: number): Promise<MenuState> {
    const cookieStore = await cookies();
    const session = await decrypt(cookieStore.get("session")?.value);
    if (!session?.userId) return { error: "Sesi tidak valid, silakan login ulang." };

    const kode = String(session.userId);
    const data = (await MenuService.getDaftarPelanggan(kode).catch(kalauGagal([]))).find((p) => String(p.kode) === kode);
    if (!data) return { error: "Data akun tidak ditemukan." };
    // pelanggan umum disimpan di tabel lain, backend /input-pelanggan hanya mengubah tabel pelanggan karyawan
    if (data.sumber && data.sumber !== "karyawan") return { error: "Pengaturan kredit hanya untuk anggota karyawan. Hubungi petugas." };

    const limit = Math.round(Number(limitBelanja));
    if (kredit && (!Number.isFinite(limit) || limit <= 0)) return { error: "Limit kredit wajib diisi." };

    try {
        const response = await fetch(`${BASE_URL}/input-pelanggan`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Accept": "application/json",
                ...(await headerPengguna()), // untuk log aktivitas
            },
            body: JSON.stringify({
                kode,
                idKategori: data.idKategori,
                // kredit dimatikan: limit lama tidak diubah
                limitBelanja: kredit ? limit : Number(data.limitBelanja ?? 0),
                kredit: kredit ? 1 : 0,
            }),
        });
        const result = await response.json().catch(() => ({}));
        if (!response.ok) return { error: result.message || "Gagal menyimpan pengaturan kredit." };

        revalidatePath("/daftarPelanggan");
        return { success: kredit ? `Kredit aktif, limit Rp ${limit.toLocaleString("id-ID")}.` : "Pembayaran kredit dimatikan." };
    } catch (error) {
        console.error("Ubah Kredit Saya Error:", error);
        return { error: "Gagal terhubung ke server." };
    }
}
