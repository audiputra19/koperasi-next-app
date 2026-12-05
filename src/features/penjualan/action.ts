"use server";

import { BASE_URL } from "@/src/lib/apiClient";
import { MenuState } from "@/src/types/menu";
import { EditKasirPayload, KasirPayload } from "@/src/types/penjualan";
import { DataBelanja, OrderBelanjaState, PreOrderPayload } from "@/src/types/belanja";
import { getSesiBoleh, getSession, headerPengguna } from "@/src/lib/session";
import { MenuService } from "@/src/features/menu/menu.service";
import { revalidatePath } from "next/cache";
import { bolehAksi } from "@/src/lib/roleAccess";
import { PengaturanService } from "@/src/features/pengaturan/pengaturan.service";

// batas tunggu simpan transaksi, agar kasir tidak menunggu tanpa kepastian
const KASIR_TIMEOUT_MS = 20000;

function pesanGagalKasir(error: unknown) {
    if ((error as { name?: string })?.name === "TimeoutError") {
        // aman ditekan ulang: backend menolak transaksi yang sama disimpan dua kali
        return "Server tidak merespons. Data transaksi tidak hilang, silakan tekan Simpan kembali.";
    }
    return "Gagal terhubung ke server. Data transaksi tidak hilang, silakan periksa koneksi lalu tekan Simpan kembali.";
}

export async function addTransaksiKasir(
    payload: KasirPayload
): Promise<MenuState> {
    try {
        const response = await fetch(`${BASE_URL}/input-kasir`, {
            method: "POST",
            signal: AbortSignal.timeout(KASIR_TIMEOUT_MS),
            headers: {
                "Content-Type": "application/json",
                "Accept": "application/json",
                ...(await headerPengguna()), // untuk log aktivitas
            },
            body: JSON.stringify(payload)
        });

        const result = await response.json();

        if (!response.ok) {
            return { error: result.message || "Gagal menyimpan transaksi ke server." };
        }

        return { success: result.message || "Transaksi berhasil disimpan!" };
    } catch (error) {
        console.error("Add Transaksi Kasir Error:", error);
        return { error: pesanGagalKasir(error) };
    }
}

export async function editTransaksiKasir(
    payload: EditKasirPayload
): Promise<MenuState> {
    try {
        const response = await fetch(`${BASE_URL}/update-kasir`, {
            method: "POST",
            signal: AbortSignal.timeout(KASIR_TIMEOUT_MS),
            headers: {
                "Content-Type": "application/json",
                "Accept": "application/json",
                ...(await headerPengguna()), // untuk log aktivitas
            },
            body: JSON.stringify({ ...payload, role: (await getSession())?.role })
        });

        const result = await response.json();

        if (!response.ok) {
            return { error: result.message || "Gagal menyimpan transaksi ke server." };
        }

        return { success: result.message || "Transaksi berhasil disimpan!" };
    } catch (error) {
        console.error("Edit Transaksi Kasir Error:", error);
        return { error: pesanGagalKasir(error) };
    }
}

// pelanggan (yang login) mengirim order dari keranjang; belum jadi penjualan sampai kasir acc
export async function buatOrderBelanja(
    items: { kodeItem: string; jumlah: number }[]
): Promise<OrderBelanjaState> {
    try {
        const session = await getSession();
        if (!session) {
            return { error: "Sesi habis, silakan login ulang." };
        }

        if (!items || items.length === 0) {
            return { error: "Keranjang masih kosong." };
        }

        if (items.some((item) => !item.kodeItem || !Number.isInteger(Number(item.jumlah)) || Number(item.jumlah) <= 0)) {
            return { error: "Jumlah barang tidak valid." };
        }

        const [daftarPelanggan, daftarItem] = await Promise.all([
            MenuService.getDaftarPelanggan(session.userId),
            MenuService.getDaftarItems(),
        ]);

        const pelanggan = daftarPelanggan.find((p) => String(p.kode) === String(session.userId));
        if (!pelanggan) {
            return { error: "Akun Anda tidak terdaftar sebagai pelanggan." };
        }

        // nama & harga diambil dari data item terbaru, bukan dari keranjang di browser
        const dataKasir: DataBelanja[] = [];
        for (const { kodeItem, jumlah } of items) {
            const item = daftarItem.find((i) => String(i.kode) === String(kodeItem));
            if (!item) {
                return { error: `Item dengan kode ${kodeItem} tidak ditemukan.` };
            }

            dataKasir.push({
                barcode: item.barcode,
                kodeItem: item.kode,
                namaItem: item.nama,
                jenis: item.jenis,
                jumlah: Number(jumlah),
                satuan: item.satuan,
                harga: Number(item.hargaJual ?? 0),
            });
        }

        const total = dataKasir.reduce((sum, item) => sum + (item.harga * item.jumlah), 0);

        const response = await fetch(`${BASE_URL}/input-order`, {
            method: "POST",
            signal: AbortSignal.timeout(KASIR_TIMEOUT_MS),
            headers: {
                "Content-Type": "application/json",
                "Accept": "application/json",
                ...(await headerPengguna()), // untuk log aktivitas
            },
            body: JSON.stringify({
                total,
                dataKasir,
                dataPelanggan: {
                    kodePelanggan: String(pelanggan.kode),
                    namaPelanggan: pelanggan.nama,
                    sumberPelanggan: pelanggan.sumber,
                },
            })
        });

        const result = await response.json();

        if (!response.ok) {
            return { error: result.message || "Gagal mengirim order." };
        }

        revalidatePath("/orderBelanja");
        return { success: result.message || "Order berhasil dikirim!", idOrder: result.idOrder, noOrder: result.noOrder ?? String(result.idOrder) };
    } catch (error) {
        console.error("Buat Order Belanja Error:", error);
        if ((error as { name?: string })?.name === "TimeoutError") {
            return { error: "Server tidak merespons. Silakan tekan Order kembali." };
        }
        return { error: "Gagal terhubung ke server, order belum terkirim." };
    }
}


// kasir acc order: transaksi dibuat dari isi order (stok, limit belanja & izin kredit dicek backend)
export async function accOrderBelanja(idOrder: number, metode: number): Promise<MenuState> {
    try {
        const session = await getSesiBoleh("order.proses");
        if (!session) {
            return { error: "Anda tidak punya izin memproses order belanja. Hubungi Admin." };
        }

        const response = await fetch(`${BASE_URL}/input-kasir`, {
            method: "POST",
            signal: AbortSignal.timeout(KASIR_TIMEOUT_MS),
            headers: {
                "Content-Type": "application/json",
                "Accept": "application/json",
                ...(await headerPengguna()), // untuk log aktivitas
            },
            body: JSON.stringify({
                idOrder,
                metode: Number(metode),
                userBuat: session.nama || "Kasir System",
            })
        });

        const result = await response.json();

        if (!response.ok) {
            return { error: result.message || "Gagal menyimpan transaksi ke server." };
        }

        revalidatePath("/daftarPenjualan");
        return { success: result.message || "Transaksi berhasil disimpan!" };
    } catch (error) {
        console.error("Acc Order Belanja Error:", error);
        return { error: pesanGagalKasir(error) };
    }
}

export async function batalOrderBelanja(idOrder: number): Promise<MenuState> {
    try {
        const session = await getSesiBoleh("order.proses");
        if (!session) {
            return { error: "Hanya Admin/Kasir yang dapat membatalkan order." };
        }

        const response = await fetch(`${BASE_URL}/batal-order`, {
            method: "POST",
            signal: AbortSignal.timeout(KASIR_TIMEOUT_MS),
            headers: {
                "Content-Type": "application/json",
                "Accept": "application/json",
                ...(await headerPengguna()), // untuk log aktivitas
            },
            body: JSON.stringify({ idOrder, userProses: session.nama || "Kasir System" })
        });

        const result = await response.json();

        if (!response.ok) {
            return { error: result.message || "Gagal membatalkan order." };
        }

        return { success: result.message || "Order dibatalkan." };
    } catch (error) {
        console.error("Batal Order Belanja Error:", error);
        return { error: "Gagal terhubung ke server, order belum dibatalkan." };
    }
}

// ===== Pre Order =====

async function kirimPreOrder(endpoint: string, body: unknown, pesanGagal: string): Promise<MenuState> {
    try {
        const response = await fetch(`${BASE_URL}${endpoint}`, {
            method: "POST",
            signal: AbortSignal.timeout(KASIR_TIMEOUT_MS),
            headers: {
                "Content-Type": "application/json",
                "Accept": "application/json",
                ...(await headerPengguna()), // untuk log aktivitas
            },
            body: JSON.stringify(body)
        });

        const result = await response.json();

        if (!response.ok) {
            return { error: result.message || pesanGagal };
        }

        return { success: result.message || "Berhasil." };
    } catch (error) {
        console.error(`Pre Order ${endpoint} Error:`, error);
        if ((error as { name?: string })?.name === "TimeoutError") {
            return { error: "Server tidak merespons, status belum pasti. Muat ulang halaman lalu cek kembali." };
        }
        return { error: "Gagal terhubung ke server, data belum tersimpan." };
    }
}

// admin/kasir: buat baru (tanpa idPo) atau ubah pre order
export async function simpanPreOrder(payload: PreOrderPayload): Promise<MenuState> {
    const session = await getSesiBoleh("preOrder.kelola");
    if (!session) {
        return { error: "Anda tidak punya izin mengatur pre order. Hubungi Admin." };
    }

    if (!payload.judul?.trim()) return { error: "Judul pre order wajib diisi." };
    if (!payload.tanggalMulai || !payload.tanggalSelesai) return { error: "Periode pre order belum lengkap." };
    if (!payload.items || payload.items.length === 0) return { error: "Pilih minimal 1 item untuk pre order." };

    return kirimPreOrder("/input-preorder", { ...payload, user: session.nama || "Kasir System" }, "Gagal menyimpan pre order.");
}

// hapus pre order (ditolak backend kalau sudah ada pesanan yang masuk penjualan)
export async function hapusPreOrder(idPo: number): Promise<MenuState> {
    const session = await getSesiBoleh("preOrder.kelola");
    if (!session) {
        return { error: "Anda tidak punya izin menghapus pre order. Hubungi Admin." };
    }

    return kirimPreOrder("/delete-preorder", { idPo }, "Gagal menghapus pre order.");
}

export async function ubahStatusPreOrder(idPo: number, aksi: "tutup" | "buka" | "batal"): Promise<MenuState> {
    const session = await getSesiBoleh("preOrder.kelola");
    if (!session) {
        return { error: "Anda tidak punya izin mengatur pre order. Hubungi Admin." };
    }

    return kirimPreOrder("/status-preorder", { idPo, aksi, user: session.nama || "Kasir System" }, "Gagal mengubah status pre order.");
}

// pesanan pre order: diisi sendiri oleh yang login (anggota/admin/kasir),
// atau diinput admin/kasir atas nama anggota lain (pelangganDipilih)
export async function kirimPesananPreOrder(
    idPo: number,
    items: { kodeItem: string; jumlah: number }[],
    catatan: string,
    pelangganDipilih?: { kode: string; sumber: string }
): Promise<MenuState> {
    const session = await getSession();
    if (!session) {
        return { error: "Sesi habis, silakan login ulang." };
    }

    if (!items || items.some((item) => !item.kodeItem || !Number.isInteger(Number(item.jumlah)) || Number(item.jumlah) < 0)) {
        return { error: "Jumlah pesanan tidak valid." };
    }
    if (!items.some((item) => Number(item.jumlah) > 0)) {
        return { error: "Isi jumlah minimal 1 item." };
    }

    try {
        const atasNamaLain = !!pelangganDipilih && String(pelangganDipilih.kode) !== String(session.userId);
        if (atasNamaLain && !bolehAksi(session.role, "preOrder.atasNama", await PengaturanService.getHakAkses())) {
            return { error: "Anda tidak punya izin menginput pesanan anggota lain. Hubungi Admin." };
        }

        const daftarPelanggan = await MenuService.getDaftarPelanggan(atasNamaLain ? undefined : session.userId);
        const pelanggan = atasNamaLain
            ? daftarPelanggan.find((p) => String(p.kode) === String(pelangganDipilih!.kode) && p.sumber === pelangganDipilih!.sumber)
            : daftarPelanggan.find((p) => String(p.kode) === String(session.userId));
        if (!pelanggan) {
            return { error: atasNamaLain ? "Anggota tidak ditemukan." : "Akun Anda tidak terdaftar sebagai pelanggan." };
        }

        return kirimPreOrder("/input-pesanan-preorder", {
            idPo,
            items,
            catatan,
            userInput: atasNamaLain ? (session.nama || "Kasir System") : null,
            dataPelanggan: {
                kodePelanggan: String(pelanggan.kode),
                namaPelanggan: pelanggan.nama,
                sumberPelanggan: pelanggan.sumber,
            },
        }, "Gagal mengirim pesanan.");
    } catch (error) {
        console.error("Kirim Pesanan Pre Order Error:", error);
        return { error: "Gagal terhubung ke server, pesanan belum terkirim." };
    }
}

// anggota hanya bisa membatalkan pesanannya sendiri selama periode berlangsung; admin/kasir kapan saja sebelum diproses
export async function batalPesananPreOrder(idPesanan: number): Promise<MenuState> {
    const session = await getSession();
    if (!session) {
        return { error: "Sesi habis, silakan login ulang." };
    }

    // petugas (izin proses pesanan) boleh membatalkan pesanan siapa saja
    const isPetugas = bolehAksi(session.role, "preOrder.proses", await PengaturanService.getHakAkses());

    return kirimPreOrder("/batal-pesanan-preorder", {
        idPesanan,
        user: session.nama || "System",
        kdPelanggan: isPetugas ? undefined : String(session.userId),
    }, "Gagal membatalkan pesanan.");
}

// kasir memproses pesanan pre order jadi penjualan (stok, limit belanja & izin kredit dicek backend)
export async function prosesPesananPreOrder(idPesanan: number, metode: number): Promise<MenuState> {
    try {
        const session = await getSesiBoleh("preOrder.proses");
        if (!session) {
            return { error: "Anda tidak punya izin memproses pesanan pre order. Hubungi Admin." };
        }

        const response = await fetch(`${BASE_URL}/input-kasir`, {
            method: "POST",
            signal: AbortSignal.timeout(KASIR_TIMEOUT_MS),
            headers: {
                "Content-Type": "application/json",
                "Accept": "application/json",
                ...(await headerPengguna()), // untuk log aktivitas
            },
            body: JSON.stringify({
                idPesananPo: idPesanan,
                metode: Number(metode),
                userBuat: session.nama || "Kasir System",
            })
        });

        const result = await response.json();

        if (!response.ok) {
            return { error: result.message || "Gagal menyimpan transaksi ke server." };
        }

        revalidatePath("/daftarPenjualan");
        return { success: result.message || "Transaksi berhasil disimpan!" };
    } catch (error) {
        console.error("Proses Pesanan Pre Order Error:", error);
        return { error: pesanGagalKasir(error) };
    }
}
