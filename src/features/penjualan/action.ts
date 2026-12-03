"use server";

import { BASE_URL } from "@/src/lib/apiClient";
import { MenuState } from "@/src/types/menu";
import { EditKasirPayload, KasirPayload } from "@/src/types/penjualan";
import { BelanjaPreviewState, BelanjaQrPayload, BelanjaQrState, BelanjaStatusState, DataBelanja } from "@/src/types/belanja";
import { getSession } from "@/src/lib/session";
import { MenuService } from "@/src/features/menu/menu.service";
import { PenjualanService } from "./penjualan.service";
import { jwtVerify, SignJWT } from "jose";
import moment from "moment-timezone";
import { revalidatePath } from "next/cache";

// batas tunggu simpan transaksi, agar kasir tidak menunggu tanpa kepastian
const KASIR_TIMEOUT_MS = 20000;

function pesanGagalKasir(error: unknown) {
    if ((error as { name?: string })?.name === "TimeoutError") {
        // aman ditekan ulang: backend menolak transaksi yang sama disimpan dua kali
        return "Server tidak merespons, status transaksi belum pasti. Tekan Simpan lagi (tidak akan dobel).";
    }
    return "Gagal terhubung ke server, transaksi belum tersimpan. Cek koneksi lalu tekan Simpan lagi.";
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
            },
            body: JSON.stringify(payload)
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
const belanjaKey = new TextEncoder().encode(process.env.SESSION_SECRET);

async function bacaQrBelanja(token: string, clockTolerance?: string): Promise<{ data?: BelanjaQrPayload; error?: string }> {
    try {
        const { payload } = await jwtVerify(String(token ?? "").trim(), belanjaKey, {
            algorithms: ["HS256"],
            clockTolerance,
        });
        const data = payload as unknown as BelanjaQrPayload;

        if (data.tipe !== "belanja" || !data.kodePelanggan || !data.tanggal || !Array.isArray(data.items) || data.items.length === 0) {
            return { error: "QR code tidak valid." };
        }

        return { data };
    } catch (error) {
        if ((error as { code?: string })?.code === "ERR_JWT_EXPIRED") {
            return { error: "QR code sudah kadaluarsa, minta pelanggan membuat QR baru." };
        }
        return { error: "QR code tidak valid." };
    }
}

// transaksi dari QR disimpan dengan tanggal = waktu QR dibuat, jadi bisa dicek apakah QR sudah diproses
async function cariTransaksiBelanja(data: BelanjaQrPayload) {
    const tgl = data.tanggal.slice(0, 10);
    const daftarPenjualan = await PenjualanService.getDaftarPenjualan(tgl, tgl);

    return daftarPenjualan.find((p) =>
        String(p.kdPelanggan) === String(data.kodePelanggan) &&
        moment(p.tanggal).tz("Asia/Jakarta").format("YYYY-MM-DD HH:mm:ss") === data.tanggal
    );
}

async function siapkanBelanja(token: string): Promise<BelanjaPreviewState> {
    const session = await getSession();
    if (!session || !["Admin", "Kasir"].includes(session.role)) {
        return { error: "Hanya Admin/Kasir yang dapat memproses QR belanja." };
    }

    const { data, error } = await bacaQrBelanja(token);
    if (!data) return { error };

    const sudahDiproses = await cariTransaksiBelanja(data);
    if (sudahDiproses) {
        return { error: `QR ini sudah diproses (No. Transaksi ${sudahDiproses.idTransaksi}).` };
    }

    const [daftarPelanggan, daftarItem] = await Promise.all([
        MenuService.getDaftarPelanggan(),
        MenuService.getDaftarItems(),
    ]);

    const pelanggan = daftarPelanggan.find((p) => String(p.kode) === String(data.kodePelanggan) && p.sumber === "karyawan");
    if (!pelanggan) {
        return { error: "Pelanggan pada QR tidak ditemukan." };
    }

    const dataKasir: DataBelanja[] = [];
    for (const [kodeItem, jumlah] of data.items) {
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

    return {
        data: {
            token,
            tanggal: data.tanggal,
            dataPelanggan: {
                kodePelanggan: String(pelanggan.kode),
                namaPelanggan: pelanggan.nama,
                sumberPelanggan: pelanggan.sumber,
            },
            dataKasir,
            total,
        }
    };
}

export async function buatQrBelanja(
    items: { kodeItem: string; jumlah: number }[]
): Promise<BelanjaQrState> {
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

        const daftarPelanggan = await MenuService.getDaftarPelanggan(session.userId);
        const pelanggan = daftarPelanggan.find((p) => String(p.kode) === String(session.userId));
        if (!pelanggan) {
            return { error: "Akun Anda tidak terdaftar sebagai pelanggan." };
        }

        const payload: BelanjaQrPayload = {
            tipe: "belanja",
            kodePelanggan: String(pelanggan.kode),
            tanggal: moment().tz("Asia/Jakarta").format("YYYY-MM-DD HH:mm:ss"),
            items: items.map((item) => [String(item.kodeItem), Number(item.jumlah)]),
        };

        const token = await new SignJWT({ ...payload })
            .setProtectedHeader({ alg: "HS256" })
            .setIssuedAt()
            .setExpirationTime("30m")
            .sign(belanjaKey);

        return { token };
    } catch (error) {
        console.error("Buat QR Belanja Error:", error);
        return { error: "Gagal membuat QR code." };
    }
}

export async function cekStatusBelanja(token: string): Promise<BelanjaStatusState> {
    try {
        const { data, error } = await bacaQrBelanja(token, "24h");
        if (!data) return { error };

        const transaksi = await cariTransaksiBelanja(data);
        if (transaksi) {
            return { status: "lunas", idTransaksi: transaksi.idTransaksi };
        }

        const { data: masihBerlaku } = await bacaQrBelanja(token);
        return { status: masihBerlaku ? "menunggu" : "kadaluarsa" };
    } catch (error) {
        console.error("Cek Status Belanja Error:", error);
        return { error: "Gagal mengecek status pembayaran." };
    }
}

export async function cekQrBelanja(token: string): Promise<BelanjaPreviewState> {
    try {
        return await siapkanBelanja(token);
    } catch (error) {
        console.error("Cek QR Belanja Error:", error);
        return { error: "Gagal terhubung ke server." };
    }
}

export async function prosesQrBelanja(token: string, metode: number): Promise<MenuState> {
    try {
        const { data, error } = await siapkanBelanja(token);
        if (!data) return { error };

        const session = await getSession();

        const result = await addTransaksiKasir({
            userBuat: session?.nama || "Kasir System",
            total: data.total,
            metode: Number(metode),
            startDate: data.tanggal,
            dataKasir: data.dataKasir,
            dataPelanggan: data.dataPelanggan,
        });

        if (result.success) {
            revalidatePath("/daftarPenjualan");
        }

        return result;
    } catch (error) {
        console.error("Proses QR Belanja Error:", error);
        return { error: "Gagal terhubung ke server." };
    }
}
