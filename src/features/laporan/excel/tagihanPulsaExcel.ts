import * as XLSX from "xlsx";
import moment from "moment-timezone";
import { TransaksiPulsa } from "@/src/types/titipanDana";

// Excel "Tagihan Pulsa <Bulan Tahun>" mengikuti contoh dari pengurus:
// TGL, NAMA, ACC, Jenis, HARGA, HARGA JUAL, LABA, Keterangan + baris TOTAL.
// Sheet kedua: rekap per anggota (total yang dipotong dari gaji).
export function exportTagihanPulsaExcel(judulBulan: string, bulan: string, data: TransaksiPulsa[]) {
    if (data.length === 0) return { success: false, message: "Belum ada transaksi pulsa di bulan ini." };

    let totalHarga = 0;
    let totalJual = 0;
    const rows = data.map((d) => {
        totalHarga += d.harga;
        totalJual += d.hargaJual;
        return [
            moment(d.tanggal, "YYYY-MM-DD").format("DD-MMM-YY"),
            d.nama || d.kdPelanggan,
            d.nomor, // teks, agar nomor panjang tidak berubah jadi 1.31626E+11
            d.jenis,
            d.harga,
            d.hargaJual,
            d.hargaJual - d.harga,
            d.keterangan,
        ];
    });

    const lembar = XLSX.utils.aoa_to_sheet([
        [`TAGIHAN PULSA ${judulBulan}`],
        [],
        ["TGL", "NAMA", "ACC", "Jenis", "HARGA", "HARGA JUAL", "LABA", "Keterangan"],
        ...rows,
        [],
        ["TOTAL", "", "", "", totalHarga, totalJual, totalJual - totalHarga, ""],
    ]);
    // kolom ACC selalu teks
    rows.forEach((_, i) => {
        const sel = lembar[XLSX.utils.encode_cell({ r: i + 3, c: 2 })];
        if (sel) { sel.t = "s"; sel.v = String(sel.v ?? ""); }
    });
    lembar["!cols"] = [{ wch: 11 }, { wch: 28 }, { wch: 18 }, { wch: 15 }, { wch: 12 }, { wch: 12 }, { wch: 10 }, { wch: 28 }];
    lembar["!merges"] = [{ s: { r: 0, c: 0 }, e: { r: 0, c: 7 } }];

    // rekap per anggota
    const peta = new Map<string, { kode: string; nama: string; jumlah: number; total: number }>();
    for (const d of data) {
        const r = peta.get(d.kdPelanggan) ?? { kode: d.kdPelanggan, nama: d.nama, jumlah: 0, total: 0 };
        r.jumlah += 1;
        r.total += d.hargaJual;
        peta.set(d.kdPelanggan, r);
    }
    const rekap = [...peta.values()].sort((a, b) => a.nama.localeCompare(b.nama, "id"));
    const lembarRekap = XLSX.utils.aoa_to_sheet([
        [`REKAP POTONG GAJI TAGIHAN PULSA ${judulBulan}`],
        [],
        ["NO", "KODE", "NAMA", "JML TRANSAKSI", "TOTAL"],
        ...rekap.map((r, i) => [i + 1, r.kode, r.nama, r.jumlah, r.total]),
        [],
        ["", "", "TOTAL", data.length, totalJual],
    ]);
    lembarRekap["!cols"] = [{ wch: 5 }, { wch: 12 }, { wch: 30 }, { wch: 15 }, { wch: 14 }];
    lembarRekap["!merges"] = [{ s: { r: 0, c: 0 }, e: { r: 0, c: 4 } }];

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, lembar, "Tagihan Pulsa");
    XLSX.utils.book_append_sheet(workbook, lembarRekap, "Rekap per Anggota");
    XLSX.writeFile(workbook, `Tagihan Pulsa ${judulBulan || bulan}.xlsx`);
    return { success: true };
}
