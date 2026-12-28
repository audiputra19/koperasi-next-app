import * as XLSX from "xlsx";
import { BarisRekapTagihan, DataRekapTagihan } from "@/src/types/laporan";

// total semua kolom angka (dipakai halaman cetak & Excel)
export function jumlahRekapTagihan(baris: BarisRekapTagihan[], kolomTitipan: string[]) {
    const titipan: Record<string, number> = Object.fromEntries(kolomTitipan.map((k) => [k, 0]));
    const t = { bon: 0, pulsa: 0, kasbon: 0, pinjamanSukarela: 0, kbPokok: 0, kbBagiHasil: 0, kbAngsuran: 0, totalPiutang: 0, sukarela: 0, wajib: 0, net: 0, titipan };
    for (const b of baris) {
        t.bon += b.bon; t.pulsa += b.pulsa; t.kasbon += b.kasbon; t.pinjamanSukarela += b.pinjamanSukarela;
        t.kbPokok += b.kbPokok; t.kbBagiHasil += b.kbBagiHasil; t.kbAngsuran += b.kbAngsuran;
        t.totalPiutang += b.totalPiutang; t.sukarela += b.sukarela; t.wajib += b.wajib; t.net += b.net;
        for (const k of kolomTitipan) titipan[k] += b.titipan[k] ?? 0;
    }
    return t;
}

// Excel mengikuti contoh pengurus "Rekap Tagihan Koperasi ke SKN": sheet Rekap (per anggota) + sheet Tagihan (rekap per jenis)
export function exportRekapTagihanExcel(data: DataRekapTagihan, namaKoperasi: string) {
    if (data.baris.length === 0) return { success: false, message: "Tidak ada tagihan di bulan ini." };
    const { kolomTitipan } = data;

    const judulKolom = ["NO", "NIK", "NAMA", "Bon Belanja", "Tagihan Pulsa", "Kasbon", "Pinjaman Sukarela", "Kredit Barang", "", ...kolomTitipan.map((_, i) => (i === 0 ? "Titipan Dana" : "")), "TOTAL PIUTANG", "Simpanan", "", "NET"];
    const subKolom = ["", "", "", "", "", "", "", "Angsuran", "Sisa", ...kolomTitipan, "", "Sukarela", "Wajib", ""];
    const jumlahKolom = judulKolom.length;
    const barisData = (b: BarisRekapTagihan, no: number | string) => [
        no, b.kode, b.nama, b.bon, b.pulsa, b.kasbon, b.pinjamanSukarela, b.kbAngsuran, b.kbSisa,
        ...kolomTitipan.map((k) => b.titipan[k] ?? 0), b.totalPiutang, b.sukarela, b.wajib, b.net,
    ];
    const barisTotal = (label: string, daftar: BarisRekapTagihan[]) => {
        const t = jumlahRekapTagihan(daftar, kolomTitipan);
        return ["", "", label, t.bon, t.pulsa, t.kasbon, t.pinjamanSukarela, t.kbAngsuran, "", ...kolomTitipan.map((k) => t.titipan[k]), t.totalPiutang, t.sukarela, t.wajib, t.net];
    };

    const karyawan = data.baris.filter((b) => b.karyawan);
    const umum = data.baris.filter((b) => !b.karyawan);
    const isi: (string | number)[][] = [
        [namaKoperasi],
        ["DAFTAR POTONGAN BON KOPERASI KARYAWAN"],
        [`PERIODE : ${data.judulBulan}`],
        judulKolom,
        subKolom,
    ];
    if (karyawan.length > 0) {
        isi.push(["", "", "Karyawan"], ...karyawan.map((b, i) => barisData(b, i + 1)), barisTotal("TOTAL KARYAWAN", karyawan), []);
    }
    if (umum.length > 0) {
        isi.push(["", "", "Non Karyawan"], ...umum.map((b, i) => barisData(b, i + 1)), barisTotal("TOTAL NON KARYAWAN", umum), []);
    }
    isi.push(barisTotal("TOTAL", data.baris));

    const lembar = XLSX.utils.aoa_to_sheet(isi);
    const kolomSesudahTitipan = 9 + kolomTitipan.length;
    lembar["!merges"] = [
        { s: { r: 0, c: 0 }, e: { r: 0, c: jumlahKolom - 1 } },
        { s: { r: 1, c: 0 }, e: { r: 1, c: jumlahKolom - 1 } },
        { s: { r: 2, c: 0 }, e: { r: 2, c: jumlahKolom - 1 } },
        { s: { r: 3, c: 7 }, e: { r: 3, c: 8 } },
        ...(kolomTitipan.length > 1 ? [{ s: { r: 3, c: 9 }, e: { r: 3, c: kolomSesudahTitipan - 1 } }] : []),
        { s: { r: 3, c: kolomSesudahTitipan + 1 }, e: { r: 3, c: kolomSesudahTitipan + 2 } },
        ...[0, 1, 2, 3, 4, 5, 6, kolomSesudahTitipan, kolomSesudahTitipan + 3].map((c) => ({ s: { r: 3, c }, e: { r: 4, c } })),
    ];
    lembar["!cols"] = [{ wch: 5 }, { wch: 10 }, { wch: 28 }, ...Array.from({ length: jumlahKolom - 3 }, () => ({ wch: 13 }))];
    lembar["!cols"][6] = { wch: 17 };
    lembar["!cols"][8] = { wch: 6 };
    // NIK sebagai teks (kode pelanggan umum mis. PL0003)
    isi.forEach((_, r) => {
        const sel = lembar[XLSX.utils.encode_cell({ r, c: 1 })];
        if (r > 4 && sel && sel.v !== "") { sel.t = "s"; sel.v = String(sel.v); }
    });

    // sheet Tagihan: rekap per jenis potongan
    const t = jumlahRekapTagihan(data.baris, kolomTitipan);
    const lembarTagihan = XLSX.utils.aoa_to_sheet([
        [`TAGIHAN KOPERASI ${data.judulBulan}`],
        [],
        ["Jenis", "Jumlah"],
        ["Bon Belanja (kredit)", t.bon],
        ["Tagihan Pulsa", t.pulsa],
        ["Kasbon", t.kasbon],
        ["Pinjaman Sukarela", t.pinjamanSukarela],
        ["Kredit Barang - Pokok", t.kbPokok],
        ["Kredit Barang - Bagi Hasil", t.kbBagiHasil],
        ...kolomTitipan.map((k) => [`Titipan ${k}`, t.titipan[k]]),
        ["Total Piutang", t.totalPiutang],
        ["Simpanan Sukarela", t.sukarela],
        ["Simpanan Wajib", t.wajib],
        [],
        ["TOTAL POTONGAN", t.net],
    ]);
    lembarTagihan["!cols"] = [{ wch: 32 }, { wch: 16 }];
    lembarTagihan["!merges"] = [{ s: { r: 0, c: 0 }, e: { r: 0, c: 1 } }];

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, lembar, "Rekap");
    XLSX.utils.book_append_sheet(workbook, lembarTagihan, "Tagihan");
    XLSX.writeFile(workbook, `Rekap Tagihan Koperasi ${data.judulBulan}.xlsx`);
    return { success: true };
}
