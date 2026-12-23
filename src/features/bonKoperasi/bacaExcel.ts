import * as XLSX from "xlsx";

// Membaca bon dari file untuk 1 bulan. Format yang dikenali:
// 1. Rekap Tagihan Koperasi (Excel pengurus / unduhan Kopsa): kolom NIK + NET
// 2. tabel sederhana: kolom NIK + salah satu POTONGAN / JUMLAH / TOTAL
// 3. CSV sistem lama tanpa judul: NIK, TAHUN, BULAN, POTONGAN, STATUS
export type HasilBacaExcel = { data: Map<string, number>; error?: undefined } | { data?: undefined; error: string };

const NAMA_BULAN = ["januari", "februari", "maret", "april", "mei", "juni", "juli", "agustus", "september", "oktober", "november", "desember"];
const KOLOM_JUMLAH = ["NET", "POTONGAN", "JUMLAH", "TOTAL"];
const teks = (v: unknown) => String(v ?? "").trim();

// "1,452,833" / "1.452.833" / "Rp 783.833,33" → angka; null = bukan angka
export function bacaAngka(v: unknown): number | null {
    if (typeof v === "number") return Number.isFinite(v) ? v : null;
    const t = teks(v).replace(/^rp\.?\s*/i, "").replace(/\s/g, "");
    if (t === "" || t === "-") return 0;
    if (!/^\d[\d.,]*$/.test(t)) return null;
    if (/^\d{1,3}([.,])\d{3}(\1\d{3})*$/.test(t)) return Number(t.replace(/[.,]/g, "")); // hanya pemisah ribuan
    const akhir = Math.max(t.lastIndexOf("."), t.lastIndexOf(","));
    if (akhir < 0) return Number(t);
    const n = Number(`${t.slice(0, akhir).replace(/[.,]/g, "")}.${t.slice(akhir + 1)}`);
    return Number.isFinite(n) ? n : null;
}

const bacaNik = (v: unknown) => (/^\d+$/.test(teks(v)) ? String(Number(teks(v))) : null);
const namaPeriode = (bulan: string) => {
    const nama = NAMA_BULAN[Number(bulan.slice(5, 7)) - 1];
    return `${nama[0].toUpperCase()}${nama.slice(1)} ${bulan.slice(0, 4)}`;
};

export function bacaExcelBon(isi: ArrayBuffer, bulan: string): HasilBacaExcel {
    let buku: XLSX.WorkBook;
    try {
        buku = XLSX.read(isi, { type: "array", raw: true });
    } catch {
        return { error: "File tidak bisa dibaca. Pakai file Excel (.xlsx, .xls) atau CSV." };
    }

    const data = new Map<string, number>();
    const tambah = (nik: string, nilai: unknown): string | null => {
        const n = bacaAngka(nilai);
        if (n === null || n < 0) return `Jumlah untuk NIK ${nik} bukan angka yang benar ("${teks(nilai)}").`;
        if (data.has(nik)) return `NIK ${nik} tercantum lebih dari sekali di file.`;
        data.set(nik, Math.round(n));
        return null;
    };

    // sheet "Rekap" didahulukan (file pengurus punya banyak sheet lain yang juga berisi angka)
    const urutan = [...buku.SheetNames].sort((a, b) => Number(/^rekap$/i.test(b.trim())) - Number(/^rekap$/i.test(a.trim())));
    for (const nama of urutan) {
        const baris = XLSX.utils.sheet_to_json<unknown[]>(buku.Sheets[nama], { header: 1, defval: "", raw: true });

        const judul = baris.slice(0, 20).findIndex((r) => r.some((c) => teks(c).toUpperCase() === "NIK"));
        if (judul >= 0) {
            const kolom = baris[judul].map((c) => teks(c).toUpperCase());
            const kolNik = kolom.indexOf("NIK");
            const kolJumlah = KOLOM_JUMLAH.map((k) => kolom.indexOf(k)).find((i) => i >= 0);
            if (kolJumlah === undefined) continue;

            const periode = baris.slice(0, judul + 1).flat().map((c) => teks(c).toLowerCase().match(/periode\s*:\s*([a-z]+)\s+(\d{4})/)).find(Boolean);
            if (periode && `${periode[1]} ${periode[2]}` !== namaPeriode(bulan).toLowerCase()) {
                return { error: `File ini untuk periode ${periode[1]} ${periode[2]}, sedangkan bulan yang dibuka ${namaPeriode(bulan)}.` };
            }
            for (const r of baris.slice(judul + 1)) {
                const nik = bacaNik(r[kolNik]);
                if (!nik) continue; // judul kelompok, baris total, pelanggan umum (PL0003)
                const salah = tambah(nik, r[kolJumlah]);
                if (salah) return { error: salah };
            }
            if (data.size > 0) return { data };
            continue;
        }

        // CSV sistem lama
        const lama = baris.filter((r) => bacaNik(r[0]) && /^20\d{2}$/.test(teks(r[1])) && /^(0?[1-9]|1[0-2])$/.test(teks(r[2])));
        if (lama.length === 0) continue;
        const sebulan = lama.filter((r) => Number(r[1]) === Number(bulan.slice(0, 4)) && Number(r[2]) === Number(bulan.slice(5, 7)));
        if (sebulan.length === 0) return { error: `File ini tidak berisi data ${namaPeriode(bulan)}.` };
        for (const r of sebulan) {
            const salah = tambah(bacaNik(r[0]) as string, r[3]);
            if (salah) return { error: salah };
        }
        return { data };
    }
    return { error: "Kolom NIK dan NET (atau POTONGAN / JUMLAH / TOTAL) tidak ditemukan di file." };
}
